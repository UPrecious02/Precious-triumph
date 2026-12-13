export const site = {
  name: 'Precious Triumph',
  studio: 'PT Digital Studio',
  tagline: 'I build websites and web apps for prop firms, clinics and SaaS teams.',
  location: 'Lagos, Nigeria',
  coords: 'Lagos · 6°31′28″N 3°22′45″E',
  email: 'designstudio@precioustriumph.com',
  whatsapp: 'https://wa.me/2348107249858',
  url: 'portfolio.precioustriumph.com',
  social: [
    { label: 'Upwork', href: 'https://www.upwork.com/freelancers/~0118bb0311feb8d4ba' },
    { label: 'Contra', href: 'https://contra.com/precious_triumph1/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/precious-triumph' },
  ],
  // The PT Digital Studio page is not designed yet. Point this at it when it exists.
  studioHref: '#',
};

export const facts = [
  { label: 'Role', value: 'Web developer' },
  { label: 'Based', value: 'Lagos, Nigeria' },
  { label: 'Since', value: '2019' },
  { label: 'Shipped', value: '100+ sites' },
];

export const roles = [
  ['Software developer', 'WordPress developer', 'Web engineer', 'Web developer'],
  ['Wix developer', 'Shopify expert', 'Plugin developer', 'Web consultant'],
  ['Team leader', 'Lifelong learner', 'Mentor to tech beginners', 'Nigerian native'],
  ['Chef 🌚', 'Pianist', 'Music lover', 'Biker'],
];

export const timeline = [
  { when: '2019', title: 'Started PT Digital Studio', text: 'Freelance web development, from Lagos.' },
  { when: 'Apr 2024', title: 'Spirit of Hope Homecare', text: 'Lead web consultant and developer.' },
  { when: 'Nov 2024', title: 'Trade Tech Solutions', text: 'Lead web and frontend developer. 50+ prop firm sites and a CRM.' },
  { when: '2025', title: 'B.Eng. Computer Engineering', text: 'Ekiti State University.' },
  { when: 'Oct 2026', title: 'CardsCo', text: 'Lead software engineer on a corporate greeting card platform.' },
  { when: '2027', title: 'Travelling the world', text: 'Planned. The laptop comes too.' },
];

export const now = [
  { title: 'Teaching', text: 'WordPress development, to people starting out.' },
  { title: 'Learning', text: 'Flutter for mobile apps, DevOps and content creation.' },
  { title: 'Building', text: 'Next.js front ends and a CRM, alongside client sites.' },
  { title: 'Posting', text: 'On TikTok. [Your handle]' },
];

// Spotify track ids. The embed shows the cover, title and a play button.
export const onRepeat = [
  { artist: 'Aṣa', song: 'Jailer', id: '0ggGTGpdhiWCQHY7UoNDI2' },
  { artist: 'Alicia Keys', song: "If I Ain't Got You", id: '3XVBdLihbNbxUwZosxcGuJ' },
  { artist: 'Billie Eilish', song: 'Birds of a Feather', id: '6dOtVTDdiauQNBQEDOtlAB' },
  { artist: 'Noah Kahan', song: 'Orbiter', id: '4W6yulge3h7FSy0zGFrNKs' },
  { artist: 'J. Cole', song: 'No Role Modelz', id: '68Dni7IE4VyPkTOH9mRWHr' },
  { artist: 'Burna Boy', song: 'Last Last', id: '4LPNkxES0zCGn6S2Y1vmJN' },
  { artist: 'Kendrick Lamar', song: 'HUMBLE.', id: '7KXjTSCq5nL1LoYtL7XAwS' },
  { artist: 'Asake', song: 'Lonely at the Top', id: '5ZtK8XAVnoaGdBXZWCEVCY' },
  { artist: 'Rema', song: 'Calm Down', id: '0prHRcmwD2Kk6no5sMovDD' },
  { artist: 'BNXN', song: 'Gwagwalada', id: '6wuMo4ZR83PhlhXhJ1S3VY' },
  { artist: 'Seyi Vibez', song: 'Chance (Na Ham)', id: '6sHKdsMcu7k8G1ZaVCsYTj' },
];

export const testimonial = {
  name: 'Tatiana',
  company: 'Spirit of Hope Homecare',
  length: '1:04',
  video: '/video/tatiana.mp4',
  poster: '/img/tatiana-frame.jpg',
  caseStudy: '/work/spirit-of-hope-homecare/',
  // `at` is the second each line starts in the video. `rest` marks the line shown before play.
  lines: [
    { at: 4, text: 'He has built my website for my home health service agency.' },
    { at: 21, text: 'My experience working with him has been really positive.' },
    { at: 26, text: "He's responsive, and whenever I have new ideas, he's open to them." },
    { at: 41, text: "I've gotten many compliments on the website." },
    { at: 52, text: 'I would definitely recommend him.', rest: true },
  ],
};
