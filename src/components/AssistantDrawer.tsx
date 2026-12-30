import { useCallback, useEffect, useRef, useState } from 'react';
import {
  X,
  Send,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  MessageSquare,
  Volume2,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { QUICK_CHAT_PROMPTS, SCHOOL_PROFILE } from '../data/schoolData';
import {
  computeRmsLevel,
  downsampleTo16k,
  float32ToPcm16Base64,
  PcmAudioPlayer,
} from '../utils/liveAudio';

export type AssistantTab = 'chat' | 'voice';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface TranscriptLine {
  id: string;
  speaker: 'caller' | 'advisor';
  text: string;
}

interface AssistantDrawerProps {
  isOpen: boolean;
  activeTab: AssistantTab;
  onTabChange: (tab: AssistantTab) => void;
  onClose: () => void;
}

type CallState = 'idle' | 'connecting' | 'connected' | 'error';

const INITIAL_ASSISTANT_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    `Hello and welcome to ${SCHOOL_PROFILE.name}. I can answer questions about our sample academic divisions, campus spaces, admissions steps, or help you prepare an inquiry. You can also switch to Live Voice Call to speak directly.`,
};

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function AssistantDrawer({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
}: AssistantDrawerProps) {
  // ---- Chat State ----
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_ASSISTANT_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // ---- Live Voice Call State ----
  const [callState, setCallState] = useState<CallState>('idle');
  const [callError, setCallError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [micLevel, setMicLevel] = useState(0);
  const [speakerLevel, setSpeakerLevel] = useState(0);
  const [voiceQuickText, setVoiceQuickText] = useState('');

  // Mutable refs for audio callbacks (prevent stale closures)
  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playerRef = useRef<PcmAudioPlayer | null>(null);
  const isMutedRef = useRef(false);
  const callTimerRef = useRef<number | null>(null);
  const levelRafRef = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const currentSpeakerRef = useRef<'caller' | 'advisor' | null>(null);
  const isCallReadyRef = useRef(false);
  const lastAdvisorAudioAtRef = useRef(0);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      setTimeout(() => inputRef.current?.focus(), 180);
    }
  }, [isOpen, activeTab]);

  // Escape key closes drawer
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const stopCall = useCallback(() => {
    if (callTimerRef.current !== null) {
      window.clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    if (levelRafRef.current !== null) {
      window.cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      if (inputAudioCtxRef.current.state !== 'closed') {
        void inputAudioCtxRef.current.close();
      }
      inputAudioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close errors
      }
      wsRef.current = null;
    }
    if (playerRef.current) {
      playerRef.current.close();
      playerRef.current = null;
    }
    currentSpeakerRef.current = null;
    isCallReadyRef.current = false;
    lastAdvisorAudioAtRef.current = 0;
    setMicLevel(0);
    setSpeakerLevel(0);
    setIsMuted(false);
    isMutedRef.current = false;
    setCallState('idle');
  }, []);

  // Ensure audio/WebSocket cleanup on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      stopCall();
    };
  }, [stopCall]);

  const appendTranscript = useCallback((speaker: 'caller' | 'advisor', chunk: string) => {
    if (!chunk) return;
    const shouldMerge = currentSpeakerRef.current === speaker;
    currentSpeakerRef.current = speaker;
    setTranscript((prev) => {
      if (shouldMerge && prev.length > 0 && prev[prev.length - 1].speaker === speaker) {
        const updated = [...prev];
        const existing = updated[updated.length - 1].text;
        const needsSpace =
          existing.length > 0 &&
          !/\s$/.test(existing) &&
          !/^\s/.test(chunk) &&
          !/^[.,!?;:'")\]}]/.test(chunk);
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          text: existing + (needsSpace ? ' ' : '') + chunk,
        };
        return updated;
      }
      return [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          speaker,
          text: chunk.trimStart(),
        },
      ];
    });
  }, []);

  const startCall = useCallback(async () => {
    stopCall();
    setCallError(null);
    setTranscript([]);
    setElapsedSeconds(0);
    setCallState('connecting');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCallError('Microphone access is not supported in this browser.');
      setCallState('error');
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch {
      setCallError('Microphone permission was denied. Please allow microphone access to place a live voice call.');
      setCallState('error');
      return;
    }

    mediaStreamRef.current = stream;
    const player = new PcmAudioPlayer();
    player.ensureContext();
    playerRef.current = player;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`);
    wsRef.current = ws;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const inputAudioCtx = new AudioCtx({ sampleRate: 16000 });
    inputAudioCtxRef.current = inputAudioCtx;
    if (inputAudioCtx.state === 'suspended') {
      try {
        await inputAudioCtx.resume();
      } catch {
        // Non-fatal; browser may resume automatically once active
      }
    }

    const source = inputAudioCtx.createMediaStreamSource(stream);
    const processor = inputAudioCtx.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;

    // Route processor cleanly through a muted gain node so browser doesn't echo mic back
    const zeroGain = inputAudioCtx.createGain();
    zeroGain.gain.value = 0;

    source.connect(processor);
    processor.connect(zeroGain);
    zeroGain.connect(inputAudioCtx.destination);

    processor.onaudioprocess = (event) => {
      if (
        !isCallReadyRef.current ||
        !wsRef.current ||
        wsRef.current.readyState !== WebSocket.OPEN
      ) {
        return;
      }
      const channelData = event.inputBuffer.getChannelData(0);
      if (isMutedRef.current) {
        setMicLevel(0);
        return;
      }

      const rms = computeRmsLevel(channelData);
      setMicLevel(rms);

      // Soft echo/barge-in gate while the advisor is speaking (and 350ms room-echo tail)
      // so speaker audio never loops back as a false "Hello!" interruption.
      const advisorRecentlyActive =
        Boolean(playerRef.current?.isPlaying()) ||
        Date.now() - lastAdvisorAudioAtRef.current < 350;
      if (advisorRecentlyActive && rms < 0.35) {
        return;
      }

      const resampled = downsampleTo16k(channelData, inputAudioCtx.sampleRate);
      const base64 = float32ToPcm16Base64(resampled);
      wsRef.current.send(JSON.stringify({ type: 'audio', data: base64 }));
    };

    const pollSpeakerLevel = () => {
      if (playerRef.current) {
        const outLevel = playerRef.current.getOutputLevel();
        if (outLevel > 0.04) {
          lastAdvisorAudioAtRef.current = Date.now();
        }
        setSpeakerLevel(outLevel);
      }
      levelRafRef.current = window.requestAnimationFrame(pollSpeakerLevel);
    };
    levelRafRef.current = window.requestAnimationFrame(pollSpeakerLevel);

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as {
          type?: string;
          data?: string;
          text?: string;
          message?: string;
        };
        if (msg.type === 'ready') {
          isCallReadyRef.current = true;
          setCallState('connected');
          if (callTimerRef.current === null) {
            callTimerRef.current = window.setInterval(() => {
              setElapsedSeconds((s) => s + 1);
            }, 1000);
          }
        } else if (msg.type === 'audio' && msg.data) {
          lastAdvisorAudioAtRef.current = Date.now();
          playerRef.current?.enqueuePcm24k(msg.data);
        } else if (msg.type === 'input_transcript' && msg.text) {
          appendTranscript('caller', msg.text);
        } else if (msg.type === 'output_transcript' && msg.text) {
          appendTranscript('advisor', msg.text);
        } else if (msg.type === 'interrupted') {
          playerRef.current?.interrupt();
          currentSpeakerRef.current = null;
        } else if (msg.type === 'turn_complete') {
          currentSpeakerRef.current = null;
        } else if (msg.type === 'error') {
          setCallError(msg.message || 'Voice call encountered an error.');
          stopCall();
          setCallState('error');
        } else if (msg.type === 'closed') {
          stopCall();
        }
      } catch {
        // Ignore malformed server message
      }
    };

    ws.onerror = () => {
      setCallError('Could not connect to the live voice server. Please try again.');
      stopCall();
      setCallState('error');
    };

    ws.onclose = () => {
      setCallState((prev) => (prev === 'error' ? 'error' : 'idle'));
    };
  }, [appendTranscript, stopCall]);

  const sendVoiceQuickText = (e: React.FormEvent) => {
    e.preventDefault();
    const text = voiceQuickText.trim();
    if (!text || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'text', text }));
    appendTranscript('caller', text);
    currentSpeakerRef.current = null;
    setVoiceQuickText('');
  };

  // ---- Chat Send Handler (SSE streaming) ----
  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isStreaming) return;

      setChatError(null);
      setInputValue('');

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
      };
      const assistantMsgId = `a-${Date.now() + 1}`;
      const historyForApi = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setMessages((prev) => [...prev, userMsg, { id: assistantMsgId, role: 'assistant', content: '' }]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: historyForApi }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          let errText = 'Unable to reach the admissions assistant.';
          try {
            const errJson = (await response.json()) as { error?: string };
            if (errJson.error) errText = errJson.error;
          } catch {
            // Keep default message
          }
          throw new Error(errText);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            const line = frame.trim();
            if (!line.startsWith('data:')) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            const parsed = JSON.parse(jsonStr) as {
              type?: string;
              text?: string;
              message?: string;
            };
            if (parsed.type === 'delta' && parsed.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: m.content + parsed.text } : m
                )
              );
            } else if (parsed.type === 'error') {
              throw new Error(parsed.message || 'Streaming error from assistant.');
            }
          }
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        const message = err instanceof Error ? err.message : 'Something went wrong.';
        setChatError(message);
        setMessages((prev) => prev.filter((m) => !(m.id === assistantMsgId && m.content === '')));
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [isStreaming, messages]
  );

  const resetChat = () => {
    abortControllerRef.current?.abort();
    setMessages([INITIAL_ASSISTANT_MESSAGE]);
    setChatError(null);
    setIsStreaming(false);
  };

  if (!isOpen) return null;

  const activeBars = 14;
  const combinedLevel = callState === 'connected' ? Math.max(micLevel, speakerLevel) : 0;
  const isAdvisorSpeaking = speakerLevel > 0.06;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Admissions Desk">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close Admissions Desk"
        onClick={onClose}
        className="fixed inset-0 bg-[#181A1F]/40 backdrop-blur-[2px] cursor-pointer"
      />

      {/* Slide-over Panel */}
      <aside className="relative z-10 w-full max-w-md bg-[#FAFAF8] border-l border-[#E2E0D8] h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#E2E0D8] bg-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#162B49]">
                Admissions Desk
              </h2>
              <p className="text-xs text-[#565A64] mt-0.5">
                {SCHOOL_PROFILE.name} · Demo Advisor
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md text-[#565A64] hover:text-[#181A1F] hover:bg-[#F2F1EC] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Interactive Segmented Tab Control */}
          <div className="mt-4 grid grid-cols-2 gap-1 p-1 bg-[#F2F1EC] rounded-lg" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              onClick={() => onTabChange('chat')}
              className={`inline-flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-white text-[#162B49] shadow-sm'
                  : 'text-[#565A64] hover:text-[#181A1F]'
              }`}
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>AI Chat</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'voice'}
              onClick={() => onTabChange('voice')}
              className={`inline-flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'voice'
                  ? 'bg-white text-[#162B49] shadow-sm'
                  : 'text-[#565A64] hover:text-[#181A1F]'
              }`}
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span>Live Call</span>
            </button>
          </div>
        </div>

        {/* Panel Body */}
        {activeTab === 'chat' ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="text-[11px] font-medium text-[#565A64] mb-1.5">
                    {msg.role === 'user' ? 'You' : 'Admissions Advisor'}
                  </span>
                  <div
                    className={`max-w-[88%] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#162B49] text-white rounded-lg rounded-tr-sm'
                        : 'bg-white text-[#181A1F] border border-[#E2E0D8] rounded-lg rounded-tl-sm'
                    }`}
                  >
                    {msg.content || (isStreaming ? 'Typing…' : '')}
                  </div>
                </div>
              ))}

              {messages.length === 1 && !isStreaming && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-medium text-[#565A64]">Quick questions</p>
                  <div className="flex flex-col gap-1.5">
                    {QUICK_CHAT_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendMessage(prompt)}
                        className="text-left text-sm px-3.5 py-2.5 bg-white hover:bg-[#F2F1EC] border border-[#E2E0D8] rounded-md text-[#181A1F] transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {chatError && (
                <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-red-50 border border-red-200 text-red-900 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
                  <span>{chatError}</span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Chat Input Footer */}
            <div className="p-4 border-t border-[#E2E0D8] bg-white">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(inputValue);
                }}
                className="flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask about grades, campus, or admissions..."
                  disabled={isStreaming}
                  className="flex-1 px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E2E0D8] rounded-md text-[#181A1F] placeholder:text-[#565A64]/70 focus:outline-none focus:border-[#162B49] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isStreaming || !inputValue.trim()}
                  aria-label="Send message"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-[#162B49] hover:bg-[#0F1F36] text-white disabled:opacity-40 transition-colors shrink-0 cursor-pointer"
                >
                  {isStreaming ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#565A64]">
                <span>Powered by Wisdom Crest Demo Assistant</span>
                <button
                  type="button"
                  onClick={resetChat}
                  className="inline-flex items-center gap-1 hover:text-[#181A1F] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Live Voice Call Tab */
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col">
              {/* Call Visualizer Card */}
              <div className="bg-white border border-[#E2E0D8] rounded-lg p-6 text-center">
                <p className="text-xs font-medium text-[#565A64]">
                  {callState === 'idle' && 'Direct voice admissions line'}
                  {callState === 'connecting' && 'Connecting microphone & live advisor…'}
                  {callState === 'connected' &&
                    (isAdvisorSpeaking ? 'Advisor speaking' : isMuted ? 'Microphone muted' : 'Listening to you')}
                  {callState === 'error' && 'Call could not connect'}
                </p>

                <p className="font-serif text-2xl font-semibold text-[#162B49] mt-2">
                  {SCHOOL_PROFILE.name}
                </p>

                <p className="text-sm text-[#565A64] tabular-nums mt-1">
                  {callState === 'connected' ? formatDuration(elapsedSeconds) : 'Real-time two-way audio'}
                </p>

                {/* Live Audio Waveform Bars (real RMS levels) */}
                <div
                  className="mt-6 h-16 flex items-center justify-center gap-1.5"
                  aria-hidden="true"
                >
                  {Array.from({ length: activeBars }).map((_, i) => {
                    const centerDistance = Math.abs(i - (activeBars - 1) / 2) / ((activeBars - 1) / 2);
                    const envelope = Math.max(0.22, 1 - centerDistance * 0.72);
                    const dynamicHeight =
                      callState === 'connected'
                        ? Math.max(10, Math.min(100, Math.round((0.18 + combinedLevel * 1.15) * envelope * 100)))
                        : callState === 'connecting'
                        ? 22
                        : 12;
                    return (
                      <div
                        key={i}
                        className={`w-1.5 rounded-full transition-all duration-100 ${
                          isAdvisorSpeaking
                            ? 'bg-[#9A7434]'
                            : callState === 'connected'
                            ? 'bg-[#162B49]'
                            : 'bg-[#D5D2C7]'
                        }`}
                        style={{ height: `${dynamicHeight}%` }}
                      />
                    );
                  })}
                </div>

                {/* Call Controls */}
                <div className="mt-6 flex items-center justify-center gap-3">
                  {callState === 'idle' || callState === 'error' ? (
                    <button
                      type="button"
                      onClick={() => void startCall()}
                      className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-md bg-[#162B49] hover:bg-[#0F1F36] text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Start Live Call</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsMuted((prev) => !prev)}
                        aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border text-sm font-medium transition-colors cursor-pointer ${
                          isMuted
                            ? 'bg-[#F2F1EC] border-[#162B49] text-[#162B49]'
                            : 'bg-white border-[#E2E0D8] text-[#181A1F] hover:bg-[#F2F1EC]'
                        }`}
                      >
                        {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={stopCall}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#9B2C2C] hover:bg-[#7F2323] text-white text-sm font-medium transition-colors cursor-pointer"
                      >
                        <PhoneOff className="w-4 h-4" />
                        <span>End Call</span>
                      </button>
                    </>
                  )}
                </div>

                {callState === 'connected' && (
                  <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#565A64]">
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Speak naturally — you can interrupt anytime.</span>
                  </p>
                )}
              </div>

              {callError && (
                <div className="mt-4 flex items-start gap-2.5 p-3.5 rounded-md bg-red-50 border border-red-200 text-red-900 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
                  <span>{callError}</span>
                </div>
              )}

              {/* Live Transcript */}
              <div className="mt-6 flex-1 min-h-[140px]">
                <h3 className="font-sans text-xs font-semibold text-[#565A64] mb-3">
                  Live call transcript
                </h3>

                {transcript.length === 0 ? (
                  <p className="text-sm text-[#565A64] leading-relaxed">
                    {callState === 'connected'
                      ? 'Audio is active. Your conversation transcript will appear here as you speak.'
                      : 'Press Start Live Call to speak with our admissions advisor using your microphone.'}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {transcript.map((line) => (
                      <div key={line.id} className="text-sm leading-relaxed">
                        <span
                          className={`font-semibold mr-2 ${
                            line.speaker === 'advisor' ? 'text-[#162B49]' : 'text-[#9A7434]'
                          }`}
                        >
                          {line.speaker === 'advisor' ? 'Advisor:' : 'You:'}
                        </span>
                        <span className="text-[#181A1F]">{line.text}</span>
                      </div>
                    ))}
                    <div ref={transcriptEndRef} />
                  </div>
                )}
              </div>
            </div>

            {/* Optional quick text prompt during active call */}
            {callState === 'connected' && (
              <div className="p-4 border-t border-[#E2E0D8] bg-white">
                <form onSubmit={sendVoiceQuickText} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={voiceQuickText}
                    onChange={(e) => setVoiceQuickText(e.target.value)}
                    placeholder="Or type a note during the call..."
                    className="flex-1 px-3.5 py-2 text-sm bg-[#FAFAF8] border border-[#E2E0D8] rounded-md text-[#181A1F] placeholder:text-[#565A64]/70 focus:outline-none focus:border-[#162B49]"
                  />
                  <button
                    type="submit"
                    disabled={!voiceQuickText.trim()}
                    aria-label="Send note to advisor"
                    className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#162B49] text-white disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
