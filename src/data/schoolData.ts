export interface AcademicProgram {
  id: string;
  index: string;
  title: string;
  grades: string;
  ages: string;
  summary: string;
  focusAreas: string[];
  schedule: string;
}

export interface CampusSpace {
  id: string;
  title: string;
  wing: string;
  caption: string;
  highlights: string[];
  image: string;
  alt: string;
}

export interface AdmissionStep {
  index: string;
  title: string;
  detail: string;
  window: string;
}

export interface SchoolFact {
  label: string;
  value: string;
  note: string;
}

export const SCHOOL_PROFILE = {
  name: 'Wisdom Crest School',
  instagramHandle: '@wisdomcrestschool',
  instagramUrl: 'https://www.instagram.com/wisdomcrestschool/',
  shortLink: 'https://share.google/FvZd3CwTn5PJrUsFS',
  tagline: 'Where curiosity meets disciplined character.',
  description:
    'A co-educational K–12 learning community designed to balance foundational scholarship, scientific inquiry, creative arts, and athletics. This interactive site is a customizable demo prepared for Wisdom Crest School.',
  demoNotice:
    'Demo profile: @wisdomcrestschool was found on Instagram via your shared link, though full campus contact details and fee schedules are not publicly indexed. Sample details below are ready to replace with official records.',
  contact: {
    phone: '+91 00000 00000 (Sample Line)',
    email: 'admissions@wisdomcrestschool.example',
    address: 'Main Campus Road, Academic Enclave (Sample Address — Maharashtra)',
    hours: 'Mon–Sat · 8:00 AM – 3:30 PM',
  },
  stats: [
    { label: 'Grades Offered', value: 'Pre-K to 12', note: 'Four structured divisions' },
    { label: 'Class Ratio', value: '18 : 1', note: 'Small mentored cohorts' },
    { label: 'Academic Balance', value: 'STEM & Arts', note: 'Labs, studio & athletics' },
    { label: 'Admissions Desk', value: 'Chat & Voice', note: 'Live demo assistant' },
  ] as SchoolFact[],
};

export const ACADEMIC_PROGRAMS: AcademicProgram[] = [
  {
    id: 'early-years',
    index: '01',
    title: 'Early Years Foundation',
    grades: 'Pre-K to KG',
    ages: 'Ages 3–5',
    summary:
      'A calm, sensory-rich environment built around storytelling, outdoor discovery, early phonics, and joyful numeracy.',
    focusAreas: ['Foundational Literacy', 'Number Sense', 'Movement & Rhythm', 'Social Confidence'],
    schedule: '8:30 AM – 12:30 PM',
  },
  {
    id: 'primary',
    index: '02',
    title: 'Primary Discovery',
    grades: 'Grades 1–5',
    ages: 'Ages 6–10',
    summary:
      'Structured reading, writing, and core mathematics paired with hands-on science observation, music, and guided library hours.',
    focusAreas: ['Bilingual Expression', 'Applied Mathematics', 'Nature & Science', 'Visual Arts'],
    schedule: '8:00 AM – 2:15 PM',
  },
  {
    id: 'middle',
    index: '03',
    title: 'Middle Years Inquiry',
    grades: 'Grades 6–8',
    ages: 'Ages 11–13',
    summary:
      'Laboratory experimentation, structured debate, coding fundamentals, and collaborative research projects across humanities and STEM.',
    focusAreas: ['Lab Sciences', 'Logic & Coding', 'Historical Inquiry', 'Public Speaking'],
    schedule: '8:00 AM – 2:45 PM',
  },
  {
    id: 'senior',
    index: '04',
    title: 'Senior Secondary Honours',
    grades: 'Grades 9–12',
    ages: 'Ages 14–18',
    summary:
      'Rigorous board-aligned preparation in Sciences, Commerce, and Humanities alongside university counselling and independent capstone work.',
    focusAreas: ['Sciences & Math', 'Commerce & Economics', 'Humanities Track', 'Career Mentorship'],
    schedule: '8:00 AM – 3:15 PM',
  },
];

export const CAMPUS_SPACES: CampusSpace[] = [
  {
    id: 'library',
    title: 'Library & Reading Hall',
    wing: 'North Courtyard Wing',
    caption:
      'Sunlit double-height reading room lined with white oak shelves, curated fiction, reference collections, and quiet seminar bays.',
    highlights: ['Quiet reading desks', 'Curated print & digital archive', 'Weekly book circles'],
    image: '/src/assets/images/academic_library_hall_1798620694648.jpg',
    alt: 'Sunlit architectural school library reading hall with arched windows and oak bookshelves',
  },
  {
    id: 'science-lab',
    title: 'Science & Robotics Studio',
    wing: 'Innovation Block',
    caption:
      'Dedicated Physics, Chemistry, Biology, and introductory robotics benches designed for guided experiments from middle years onward.',
    highlights: ['Microscopy & wet-lab benches', 'Modular robotics kits', 'Small-group supervision'],
    image: '/src/assets/images/science_innovation_lab_1798620694330.jpg',
    alt: 'Students working with microscopes and wooden robotics prototypes in a bright school lab',
  },
  {
    id: 'arts-studio',
    title: 'Fine Arts & Ceramics Atelier',
    wing: 'West Garden Pavilion',
    caption:
      'North-facing studio with natural daylight for drawing, oil painting, clay pottery, printmaking, and student portfolio exhibitions.',
    highlights: ['Easel painting bays', 'Kiln & ceramics shelving', 'Annual showcase gallery'],
    image: '/src/assets/images/creative_arts_studio_1798620694864.jpg',
    alt: 'Airy school fine arts and design studio with easels, wooden worktables, and ceramics',
  },
];

export const ATHLETICS_FEATURE = {
  title: 'Athletics Field & Sports Pavilion',
  wing: 'East Grounds',
  caption:
    'A full-size natural turf field wrapped by an all-weather running track and timber pavilion hosting daily physical education, football, athletics, and inter-school meets.',
  image: '/src/assets/images/campus_athletics_field_1798620692683.jpg',
  alt: 'Green school athletics playing field and running track beside a timber sports pavilion at golden hour',
  metrics: [
    { label: 'Track Surface', value: '400m All-Weather' },
    { label: 'Core Sports', value: 'Football · Track · Cricket · Badminton' },
    { label: 'Coaching Cadence', value: 'Daily Scheduled Periods' },
  ],
};

export const HERO_MEDIA = {
  image: '/src/assets/images/hero_campus_courtyard_1798620693043.jpg',
  alt: 'Wisdom Crest School campus courtyard with warm limestone and cedar architecture in morning sunlight',
};

export const ADMISSION_STEPS: AdmissionStep[] = [
  {
    index: '01',
    title: 'Initial Inquiry',
    detail: 'Speak with our AI Admissions Advisor via chat or live voice call, or submit the inquiry form below.',
    window: 'Year-round',
  },
  {
    index: '02',
    title: 'Campus Walkthrough',
    detail: 'Visit classrooms, laboratories, library halls, and sports grounds with a faculty coordinator.',
    window: 'By appointment',
  },
  {
    index: '03',
    title: 'Student Interaction',
    detail: 'An age-appropriate conversation and foundational readiness check focused on curiosity and comfort.',
    window: 'Rolling dates',
  },
  {
    index: '04',
    title: 'Offer & Enrolment',
    detail: 'Complete documentation, orientation welcome pack, and academic term onboarding.',
    window: 'Within 7 working days',
  },
];

export const SAMPLE_FEES = [
  { division: 'Early Years (Pre-K – KG)', tuition: 'Sample placeholder · Contact office', cadence: 'Quarterly' },
  { division: 'Primary (Grades 1 – 5)', tuition: 'Sample placeholder · Contact office', cadence: 'Quarterly' },
  { division: 'Middle Years (Grades 6 – 8)', tuition: 'Sample placeholder · Contact office', cadence: 'Quarterly' },
  { division: 'Senior Secondary (Grades 9 – 12)', tuition: 'Sample placeholder · Contact office', cadence: 'Quarterly' },
];

export const QUICK_CHAT_PROMPTS = [
  'How do admissions work at Wisdom Crest?',
  'Which grades and programs do you offer?',
  'Tell me about the science lab and arts studio',
  'Can I schedule a campus tour?',
];
