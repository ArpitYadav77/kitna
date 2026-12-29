// lines.ts — everything the game says back.
export const RIGHT = ['Shabaash! 🔥', 'Bilkul sahi!', 'Kya baat hai!', 'Ekdum correct!', 'Arre waah!', 'Full marks!', 'Pakad liya!', 'Ustaad!'];
export const FAST = ['Itni jaldi?!', 'Bijli ho tum! ⚡', 'Sochne ka time bhi nahi liya!'];
export const STREAK = ['Bhai, kya dimaag hai!', 'Rukna mat!', 'Aag laga di! 🔥', 'Koi roko isko!'];
export const WRONG = ['Arey yaar!', 'Oops! Galat jawab!', 'Koi nahi, next try!', 'Ye kya kar diya!', 'Itna confidence, phir bhi galat!', 'Dil toot gaya. 💔'];
export const LATE = ['Time khatam!', 'So gaye kya?', 'Ghadi jeet gayi! ⏰'];

export function finalLine(right: number, of: number): [string, string] {
  if (right === of) return ['Champion mil gaya! 🏆', `${of} mein se ${of}. Internet pe rehte ho kya?`];
  if (right >= of * 0.8) return ['Champion mil gaya! 🏆', 'Bhai, kya dimaag hai!'];
  if (right >= of * 0.6) return ['Kya khela hai!', 'Champion banne se bas thoda door.'];
  if (right >= of * 0.4) return ['Theek-thaak!', 'Ek aur round banta hai.'];
  return ['Koi nahi, next try!', 'Thoda aur scroll karna padega.'];
}
