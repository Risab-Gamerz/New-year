import { assetUrl } from './assetUrl';

// `aspect` is width / height of each real photo, so the 3D frames fit the
// picture instead of cropping it. Update it if you replace a photo.
export const PHOTOS = [
  { src: assetUrl('/images/photo1.jpg'), aspect: 960 / 1114, caption: 'Little moments, endless memories.' },
  { src: assetUrl('/images/photo2.jpg'), aspect: 1600 / 1200, caption: 'Every picture has a story.' },
  { src: assetUrl('/images/photo3.jpg'), aspect: 1200 / 1600, caption: 'Some memories deserve to last forever.' },
  { src: assetUrl('/images/photo4.jpg'), aspect: 1200 / 1600, caption: 'With you, ordinary days feel like magic.' },
  { src: assetUrl('/images/photo5.jpg'), aspect: 1200 / 1600, caption: 'My favourite place is right beside you.' },
  { src: assetUrl('/images/photo6.jpg'), aspect: 1086 / 1448, caption: "Here's to a thousand more moments." },
];

export const STAR_MESSAGES = [
  'You make ordinary days feel like a celebration, Chenu.',
  'I still smile when your name lights up my phone.',
  "24 April was the best 'hello' of my life.",
  'You are my favourite person to annoy.',
  'Every version of you is my favourite version.',
  'I would choose you in every universe.',
  'Your laugh is my favourite sound.',
  'Thank you for being my safe place.',
  'You make my heart feel at home.',
  'I hope we never run out of silly songs and late-night talks.',
  'You are the best part of my every day.',
  'One year wiser, same butterflies.',
  'My favourite chapter always has you in it.',
  'Home is wherever your hand finds mine.',
];

export const NAV_ITEMS = [
  { id: 'story', label: 'Our Story' },
  { id: 'memories', label: 'Our Memories' },
  { id: 'music', label: 'Our Song' },
  { id: 'letter', label: 'A Letter' },
  { id: 'date', label: 'Our Date' },
  { id: 'finale', label: 'Our Forever' },
];

export const CHAPTERS = [
  {
    kicker: 'Chapter 01',
    date: '24 April',
    title: 'Our First Conversation',
    text: 'Every beautiful story has a beginning. Ours started with a simple conversation on 24 April.',
  },
  {
    kicker: 'Chapter 02',
    date: '1 July',
    title: 'The Day We Became Us ❤️',
    text: 'And somewhere between conversations, smiles and little moments, we became something more.',
  },
];

// The letter is kept exactly as Risab wrote it.
export const LETTER = {
  salutation: 'Dear Chenu,',
  body: [
    'As we step into another year, I want you to know how much you mean to me.',
    'It all started with a simple conversation on 24 April, and on 1 July, our story became something even more beautiful.',
    'I never knew that someone could become such an important part of my everyday life.',
    'Every conversation, every little argument, every laugh and every beautiful memory has become a part of our journey.',
    'I know neither of us is perfect. We have our own flaws, misunderstandings and difficult days. But I want to keep learning, growing and understanding each other.',
    'I hope this new year brings you happiness, success, peace and everything your heart wishes for.',
    'And I hope we get to create countless more memories together.',
    'Thank you for being my Chenu.',
    'Happy New Year 2027.',
  ],
  closing: 'With all my love,',
  signature: 'Risab ❤️',
};

export const HEART_POKE_LINES = [
  'You just made my heart skip a beat.',
  'Careful, that heart belongs to you.',
  'It beats your name, every single time.',
];
