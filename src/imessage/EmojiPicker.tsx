import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Car,
  ChevronLeft,
  Clock,
  Flag,
  Hand,
  Heart,
  Lightbulb,
  PawPrint,
  Pizza,
  Search,
  Shapes,
  Smile,
  Sparkles,
  Sticker as StickerIcon,
  Upload,
  X,
} from 'lucide-react';
import type { MediaAttachment } from '../types';
import { computeSha256 } from '../utils/vaultMarkdown';
import { deleteAsset, getAsset, putAsset, useAppearance } from './appearance';

/* ------------------------------------------------------------------ */
/* Saved stickers: drop files into public/stickers/ plus a           */
/* manifest.json there ([{"name":"happy dog","url":"/stickers/x.webp"}]) */
/* and they appear here under the names you assigned.                */
/* ------------------------------------------------------------------ */
export interface SavedSticker {
  name: string;
  url: string;
}

const CATEGORIES: Array<{ id: string; label: string; icon: typeof Smile; emojis: string }> = [
  {
    id: 'smileys',
    label: 'Smileys & People',
    icon: Smile,
    emojis:
      '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 🫠 😉 😊 😇 🥰 😍 🤩 😘 😗 ☺️ 😚 😙 🥲 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🫢 🫣 🤫 🤔 🫡 🤨 😐 😑 😶 🫥 😶‍🌫️ 😏 😒 🙄 😬 😮‍💨 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 😵‍💫 🤯 🤠 🥳 🥸 😎 🤓 🧐 😕 😟 🙁 ☹️ 😮 😯 😲 😳 🥺 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️ 💩 🤡 👹 👺 👻 👽 👾 🤖 👶 👧 🧒 👦 👩 🧑 👨 🧑‍🦱 🧑‍🦰 🧑‍🦳 🧑‍🦲 👱‍♂️ 👱‍♀️ 🧔 👨‍🦰 👨‍🦱 👨‍🦳 👨‍🦲 🧕 👳‍♂️ 👳‍♀️ 🧔‍♂️ 🎅 🤶 🦸 🦸‍♂️ 🦸‍♀️ 🦹 🦹‍♂️ 🦹‍♀️ 🧙 🧙‍♂️ 🧙‍♀️ 🧚 🧚‍♂️ 🧚‍♀️ 🧛 🧛‍♂️ 🧛‍♀️ 🧜 🧜‍♂️ 🧜‍♀️ 🧝 🧝‍♂️ 🧝‍♀️ 🧞 🧞‍♂️ 🧞‍♀️ 🧟 🧟‍♂️ 🧟‍♀️ 🧖 🧖‍♂️ 🧖‍♀️ 🧗 🧗‍♂️ 🧗‍♀️ 🤴 👸 👳 🧕 👰 🤵 🥷 👮 👮‍♂️ 👮‍♀️ 🕵️ 🕵️‍♂️ 🕵️‍♀️ 💂 💂‍♂️ 💂‍♀️ 👷 👷‍♂️ 👷‍♀️ 👳‍♂️ 👳‍♀️ 🕴️ 🕴️‍♂️ 🕴️‍♀️ 👩‍⚕️ 👨‍⚕️ 👩‍🎓 👨‍🎓 👩‍🏫 👨‍🏫 👩‍⚖️ 👨‍⚖️ 👩‍🌾 👨‍🌾 👩‍🍳 👨‍🍳 👩‍🔧 👨‍🔧 👩‍🏭 👨‍🏭 👩‍💼 👨‍💼 👩‍🔬 👨‍🔬 👩‍💻 👨‍💻 👩‍🎤 👨‍🎤 👩‍🎨 👨‍🎨 👩‍✈️ 👨‍✈️ 👩‍🚀 👨‍🚀 👩‍🚒 👨‍🚒',
  },
  {
    id: 'gestures',
    label: 'Hands & gestures',
    icon: Hand,
    emojis:
      '👋 🤚 🖐️ ✋ 🖖 🫳 🫴 🫷 🫸 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 🫵 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦾 🦿 🦵 🦶 👂 🦻 👃 🧠 🫀 🫁 🦷 🦴 👀 👁️ 👅 👄 🫦 💋 🩸 👶 👧 🧒 👦 👨 👩 🧑 👴 👵 👲 👱‍♀️ 👱‍♂️ 🧔 👩‍🦰 👨‍🦰 👩‍🦱 👨‍🦱 👩‍🦳 👨‍🦳 👩‍🦲 👨‍🦲',
  },
  {
    id: 'hearts',
    label: 'Hearts & celebration',
    icon: Heart,
    emojis:
      '❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💌 💯 💢 🔥 ✨ ⭐ 🌟 💫 🎉 🎊 🎈 🎁 🏆 🥇 🥈 🥉 🏅 🎖️ 🪙 💰 💸 💵 💎 👑 🎓 ⚽ 🏀 🎾 🏐 🏉 🎱 🥏 🎳 🪀 🏓 🏸 🥊 🥋 🛹 🛼 🛷 ⛸️ 🥌 🎿 ⛷️ 🏂 🪂 🏄 🚣 🧗 🚵 🚴 🏇 🏊 ⛹️ 🏋️ 🚶 🏃 🕺 💃 🕴️ 👯 🧖 🎮 🎲 🎯 🎨 🎭 🎤 🎧 🎸 🥁 🎺 🎻 🃏 🎴 🌈 ☀️ 🌙 🌍 🌎 🌏 💧 🌊 ❄️ ⚡ 💥 💫',
  },
  {
    id: 'animals',
    label: 'Animals & nature',
    icon: PawPrint,
    emojis:
      '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐒 🐔 🐧 🐦 🐤 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🦟 🦗 🕷️ 🦂 🐢 🐍 🦎 🐙 🦑 🦐 🦀 🐡 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐅 🐆 🦓 🦍 🦧 🐘 🦛 🦏 🐪 🐫 🦙 🦒 🐃 🐂 🐄 🐎 🐖 🐏 🐑 🦌 🐐 🐓 🦃 🦚 🦜 🦢 🦩 🕊️ 🐇 🦝 🦨 🦡 🦦 🦥 🐁 🐀 🐿️ 🦔 🌲 🌳 🌴 🌱 🌿 ☘️ 🍀 🎍 🪴 🌵 🌾 🌷 🌸 💮 🏵️ 🌹 🥀 🌺 🌻 🌼 🌽 🍄 🌰 🪺 🐚 🪨',
  },
  {
    id: 'food',
    label: 'Food & drink',
    icon: Pizza,
    emojis:
      '🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🫑 🌽 🥕 🫒 🧄 🧅 🥔 🍠 🥐 🥯 🍞 🥖 🥨 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🦴 🌭 🍔 🍟 🍕 🥪 🥙 🧆 🌮 🌯 🫔 🥗 🥘 🫕 🥫 🍝 🍜 🍲 🍛 🍚 🍙 🍘 🥟 🦪 🍤 🍣 🍥 🥠 🥮 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🌰 🥜 🍯 🥛 🍼 🫖 ☕ 🍵 🧃 🥤 🧋 🍶 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🧉',
  },
  {
    id: 'travel',
    label: 'Travel & places',
    icon: Car,
    emojis:
      '🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🏍️ 🛵 🚲 🛴 🚏 🛣️ 🛤️ ⛽ 🚨 🚔 🚍 🚘 🚖 🚡 🚠 🚟 🚃 🚋 🚞 🚝 🚄 🚅 🚈 🚂 🚆 🚇 🚊 🚉 ✈️ 🛫 🛬 🛩️ 💺 🚁 🚟 🚀 🛸 ⛵ 🛥️ 🚤 ⛴️ 🚢 ⚓ 🏖️ 🏝️ 🏜️ 🌋 ⛰️ 🏔️ 🗻 🏕️ 🏙️ 🌆 🌇 🌃 🏘️ 🏚️ 🏠 🏡 🏢 🏣 🏤 🏥 🏦 🏨 🏩 🏪 🏫 🏬 🏭 🏯 🏰 💒 🗼 🗽 🗿 ⛩️ 🕌 🛕 ⛪ 🎡 🎢 🎠 ⛲ ⛺ 🌁 🌌 🎆 🎇 🎑 🌉 🌗 🌘 🌑 🌒 🌓 🌔 🌕 🌖 🌗 🌘',
  },
  {
    id: 'objects',
    label: 'Objects',
    icon: Lightbulb,
    emojis:
      '⌚ 📱 📲 💻 ⌨️ 🖥️ 🖨️ 🖱️ 🖲️ 🕹️ 💽 💾 💿 📀 📷 📸 📹 🎥 📽️ 🎞️ 📞 ☎️ 📟 📠 📺 📻 🎙️ 🎚️ 🎛️ ⏱️ ⏲️ ⏰ ⏳ ⌛ 📡 🔋 🪫 🔌 💡 🔦 🕯️ 🪔 🧯 🧺 🚿 🛁 🧼 🪥 🧽 🧹 🧻 🚽 🔧 🔨 ⚒️ 🛠️ ⛏️ 🪓 🪚 🔩 ⚙️ 🧲 🔫 💣 ⚔️ 🛡️ 🚬 ⚰️ 🪦 ⚱️ 🔮 📿 🧿 💈 ⚗️ 🔭 🔬 🕳️ 🛒 🚪 🪟 🛗 🪜 📦 🏷️ ✂️ 📌 📎 🖊️ 🖋️ 🖌️ 🖍️ 📝 ✏️ 🔍 🔎 🔏 🔐 🔒 🔓 📩 📨 📤 📥 📧 📬 📪 📫 📭 📮 📯 📜 📃 📄 📑 🗓️ 📆 📅 🗒️ 🗂️ 📋 📊 📈 📉 🔖 🔗 ⛓️ 🗺️ 🧭 🏺 💼 📁 📂 🗃️ 🗄️',
  },
  {
    id: 'symbols',
    label: 'Symbols',
    icon: Shapes,
    emojis:
      '✅ ❎ ✳️ ❌ ❓ ❔ ❕ ❗ ‼️ ⁉️ 🔴 🟠 🟡 🟢 🔵 🟣 🟤 ⚫ ⚪ 🟥 🟧 🟨 🟩 🟦 🟪 🟫 ⬛ ⬜ 🔺 🔻 🔸 🔹 🔶 🔷 🔘 🔲 🔳 ▪️ ▫️ ◾ ◽ ◼️ ◻️ ⭕ ✔️ ☑️ ➕ ➖ ➗ ✖️ ♾️ 💲 💱 ™️ ℹ️ Ⓜ️ 🆎 🆑 🆚 🆖 🆘 🆙 🆔 🚻 🚭 🚯 🚳 🚱 🔞 📵 🔇 🔕 🚫 💬 💭 🗨️ 🗯️ ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ ⛎ 🔯 ✡️ ☸️ ✝️ ☯️ ☦️ 🕉️ ☪️ 🛐 ⚛️ 🕎 🔱 ☮️ ♻️ ⚜️ 🔆 ♿',
  },
  {
    id: 'flags',
    label: 'Flags',
    icon: Flag,
    emojis:
      '🏳️ 🏴 🏁 🚩 🏳️‍🌈 🏳️‍⚧️ 🇬🇭 🇳🇬 🇰🇪 🇿🇦 🇪🇬 🇲🇦 🇺🇸 🇬🇧 🇨🇦 🇦🇺 🇳🇿 🇮🇪 🇫🇷 🇩🇪 🇮🇹 🇪🇸 🇵🇹 🇳🇱 🇧🇪 🇸🇪 🇳🇴 🇩🇰 🇫🇮 🇵🇱 🇦🇹 🇨🇭 🇬🇷 🇹🇷 🇷🇺 🇺🇦 🇷🇴 🇭🇺 🇨🇿 🇭🇷 🇷🇸 🇧🇬 🇮🇱 🇦🇪 🇸🇦 🇶🇦 🇰🇼 🇴🇲 🇧🇭 🇮🇶 🇮🇷 🇵🇰 🇮🇳 🇧🇩 🇱🇰 🇳🇵 🇦🇫 🇨🇳 🇯🇵 🇰🇷 🇹🇼 🇭🇰 🇸🇬 🇲🇾 🇮🇩 🇹🇭 🇻🇳 🇵🇭 🇲🇲 🇰🇭 🇱🇦 🇧🇳 🇧🇷 🇦🇷 🇨🇱 🇨🇴 🇵🇪 🇻🇪 🇪🇨 🇧🇴 🇵🇾 🇺🇾 🇲🇽 🇬🇹 🇨🇺 🇯🇲 🇭🇹 🇩🇴 🇵🇦 🇨🇷 🇹🇿 🇺🇬 🇷🇼 🇧🇮 🇪🇹 🇸🇴 🇸🇸 🇰🇪 🇹🇿 🇲🇿 🇿🇲 🇿🇼 🇧🇼 🇳🇦 🇦🇴 🇲🇬 🇲🇺 🇸🇨 🇬🇭 🇨🇮 🇸🇳 🇲🇱 🇳🇪 🇧🇫 🇨🇲 🇸🇩 🇹🇩 🇪🇷 🇩🇯',
  },
];

const EMOJI_NAMES: Record<string, string> = {
  '😀': 'grinning face', '😃': 'smiling face', '😄': 'happy face', '😁': 'beaming face',
  '😆': 'laughing face', '😅': 'sweat smile', '🤣': 'rofl laughing', '😂': 'joy tears',
  '❤️': 'red heart', '🔥': 'fire lit', '👍': 'thumbs up like', '👎': 'thumbs down',
  '👏': 'clapping hands applause', '🙏': 'praying hands thanks please', '😮': 'surprised face',
  '😢': 'crying face sad', '😭': 'loudly crying sob', '😴': 'sleepy', '😎': 'cool sunglasses',
  '🤔': 'thinking hmm', '😡': 'angry face', '🎉': 'party celebration', '🎁': 'gift present',
  '😘': 'kiss face', '😍': 'heart eyes love', '🥰': 'smiling hearts love', '😋': 'yum delicious',
  '💯': 'hundred keep it real', '💪': 'strong muscle flex', '🙌': 'hands raised praise',
  '🤝': 'handshake deal', '👋': 'waving hello hi', '✌️': 'victory peace hands', '🤞': 'crossed fingers luck',
  '🐶': 'dog puppy', '🐱': 'cat kitten', '🍕': 'pizza slice', '☕': 'coffee cup',
};

const ONLINE_PACKS: Array<{ name: string; hue: number; stickers: Array<{ emoji: string; caption: string }> }> = [
  {
    name: 'Big feelings',
    hue: 262,
    stickers: [
      { emoji: '😂', caption: 'crying laughing' }, { emoji: '😮', caption: 'wait, what?' },
      { emoji: '😱', caption: 'no way!' }, { emoji: '🥹', caption: 'so grateful' },
      { emoji: '😴', caption: 'sleepy vibes' }, { emoji: '🤯', caption: 'mind blown' },
      { emoji: '🥳', caption: 'let’s gooo' }, { emoji: '😎', caption: 'too cool' },
    ],
  },
  {
    name: 'Everyday reactions',
    hue: 199,
    stickers: [
      { emoji: '👍', caption: 'got it' }, { emoji: '👌', caption: 'perfect' },
      { emoji: '👏', caption: 'bravo' }, { emoji: '🙏', caption: 'thank you' },
      { emoji: '🤝', caption: 'deal' }, { emoji: '💪', caption: 'strong' },
      { emoji: '🔥', caption: 'fire' }, { emoji: '💯', caption: '100%' },
    ],
  },
  {
    name: 'Cute animals',
    hue: 145,
    stickers: [
      { emoji: '🐶', caption: 'good boy' }, { emoji: '🐱', caption: 'meow' },
      { emoji: '🦊', caption: 'clever fox' }, { emoji: '🐼', caption: 'panda mood' },
      { emoji: '🦁', caption: 'king energy' }, { emoji: '🐸', caption: 'fresh frog' },
      { emoji: '🦄', caption: 'magic' }, { emoji: '🐥', caption: 'tiny chick' },
    ],
  },
  {
    name: 'Party animals',
    hue: 320,
    stickers: [
      { emoji: '🦄', caption: 'party unicorn' }, { emoji: '🐸', caption: 'party frog' },
      { emoji: '🦩', caption: 'fancy flamingo' }, { emoji: '🐙', caption: 'party octopus' },
      { emoji: '🦋', caption: 'flutter by' }, { emoji: '🐢', caption: 'slow party' },
      { emoji: '🦉', caption: 'wise owl' }, { emoji: '🐝', caption: 'busy bee' },
    ],
  },
  {
    name: 'Sweet treats',
    hue: 200,
    stickers: [
      { emoji: '🍩', caption: 'donut worry' }, { emoji: '🍦', caption: 'ice cream' },
      { emoji: '🧁', caption: 'cupcake mood' }, { emoji: '🍭', caption: 'sweet tooth' },
      { emoji: '🍓', caption: 'berry sweet' }, { emoji: '☕', caption: 'coffee first' },
      { emoji: '🍰', caption: 'cake day' }, { emoji: '🥤', caption: 'sip sip' },
    ],
  },
  {
    name: 'Foodie',
    hue: 24,
    stickers: [
      { emoji: '🍔', caption: 'burger time' }, { emoji: '🍕', caption: 'pizza o’clock' },
      { emoji: '🍩', caption: 'donut worry' }, { emoji: '🍰', caption: 'cake day' },
      { emoji: '☕', caption: 'coffee first' }, { emoji: '🌮', caption: 'taco tuesday' },
      { emoji: '🍦', caption: 'ice cream' }, { emoji: '🍓', caption: 'berry sweet' },
    ],
  },
];

const GIF_TOPICS: Array<{ emoji: string; caption: string; keywords: string; hue: number }> = [
  { emoji: '😂', caption: 'done laughing', keywords: 'happy laugh lol joy birthday dance', hue: 262 },
  { emoji: '🎉', caption: 'party time', keywords: 'happy birthday party celebrate', hue: 320 },
  { emoji: '🐶', caption: 'happy puppy', keywords: 'happy dog puppy cute', hue: 36 },
  { emoji: '💃', caption: 'happy dance', keywords: 'happy dance move', hue: 199 },
  { emoji: '😍', caption: 'in love', keywords: 'happy love hearts', hue: 340 },
  { emoji: '🔥', caption: 'on fire', keywords: 'fire lit hot', hue: 16 },
  { emoji: '🎂', caption: 'birthday cake', keywords: 'happy birthday cake', hue: 290 },
  { emoji: '🌈', caption: 'rainbow vibes', keywords: 'happy rainbow color', hue: 150 },
  { emoji: '☕', caption: 'coffee mood', keywords: 'morning coffee happy', hue: 30 },
  { emoji: '🐱', caption: 'happy cat', keywords: 'happy cat cute kitten', hue: 190 },
  { emoji: '👏', caption: 'yay applause', keywords: 'happy clap yay', hue: 220 },
  { emoji: '🥳', caption: 'celebrating', keywords: 'happy party celebrate birthday', hue: 275 },
  { emoji: '🍕', caption: 'pizza day', keywords: 'food pizza happy', hue: 8 },
  { emoji: '🦄', caption: 'magical', keywords: 'happy unicorn magic', hue: 300 },
  { emoji: '💖', caption: 'with love', keywords: 'happy love hearts sweet', hue: 330 },
  { emoji: '😎', caption: 'too cool', keywords: 'happy cool sunglasses', hue: 205 },
  { emoji: '🐼', caption: 'panda vibes', keywords: 'happy panda chill', hue: 160 },
  { emoji: '⭐', caption: 'superstar', keywords: 'happy star shine', hue: 48 },
];

function emojiStickerDataUrl(emoji: string, caption: string, hue: number): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512' viewBox='0 0 512 512'>
  <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
    <stop offset='0%' stop-color='hsl(${hue} 85% 72%)'/><stop offset='100%' stop-color='hsl(${(hue + 45) % 360} 85% 58%)'/>
  </linearGradient></defs>
  <rect width='512' height='512' rx='72' fill='url(#g)'/>
  <text x='256' y='300' font-size='250' text-anchor='middle' dominant-baseline='middle'>${emoji}</text>
  <text x='256' y='452' font-size='38' font-family='Arial, sans-serif' font-weight='700' fill='rgba(0,0,0,0.72)' text-anchor='middle'>${caption.replace(/[<>&"']/g, '')}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

interface CustomSticker {
  id: string;
  name: string;
  url: string;
}

interface StickerItem {
  key: string;
  name: string;
  url?: string;
  emoji?: string;
  caption?: string;
  hue?: number;
  packName?: string;
  packCount?: number;
  customId?: string;
  savedUrl?: string;
}

export function EmojiPicker({
  onInsertEmoji,
  onSendSticker,
  onClose,
  onNotify,
}: {
  onInsertEmoji: (emoji: string) => void;
  onSendSticker: (media: MediaAttachment) => void;
  onClose: () => void;
  onNotify?: (message: string) => void;
}) {
  const [mode, setMode] = useState<'emoji' | 'stickers'>('emoji');
  const [gifOpen, setGifOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [recents, setRecents] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('claw-recent-emojis') || '[]') as string[]; } catch { return []; }
  });
  const [customs, setCustoms] = useState<CustomSticker[]>([]);
  const [savedManifest, setSavedManifest] = useState<SavedSticker[]>([]);
  const [removedKeys, setRemovedKeys] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('claw-removed-stickers') || '[]') as string[]; } catch { return []; }
  });
  const [renames, setRenames] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem('claw-sticker-renames') || '{}') as Record<string, string>; } catch { return {}; }
  });
  const [menuFor, setMenuFor] = useState<StickerItem | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmRemove, setConfirmRemove] = useState<StickerItem | null>(null);
  const [viewingPack, setViewingPack] = useState<{ name: string; hue: number; items: StickerItem[] } | null>(null);
  const [storeOpen, setStoreOpen] = useState(false);
  const [addedPacks, setAddedPacks] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('claw-online-packs');
      return raw ? (JSON.parse(raw) as string[]) : ['Big feelings', 'Everyday reactions'];
    } catch { return ['Big feelings', 'Everyday reactions']; }
  });
  const visiblePacks = ONLINE_PACKS.filter((pack) => addedPacks.includes(pack.name));
  const addPack = (name: string) => {
    setAddedPacks((prev) => {
      const next = [...new Set([...prev, name])];
      try { localStorage.setItem('claw-online-packs', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    onNotify?.(`"${name}" added to your stickers`);
  };
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pressTimer = useRef<number | null>(null);
  const uploadRef = useRef<HTMLInputElement | null>(null);

  // Load saved manifest + uploaded custom stickers
  useEffect(() => {
    let cancelled = false;
    void fetch('/stickers/manifest.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((data: SavedSticker[]) => { if (!cancelled && Array.isArray(data)) setSavedManifest(data); })
      .catch(() => undefined);
    void (async () => {
      try {
        const index = (await getAsset<Array<{ id: string; name: string }>>('custom-sticker-index')) || [];
        const loaded: CustomSticker[] = [];
        for (const entry of index) {
          const blob = await getAsset<Blob>(`custom-sticker-${entry.id}`);
          if (blob) loaded.push({ id: entry.id, name: entry.name, url: URL.createObjectURL(blob) });
        }
        if (!cancelled) setCustoms(loaded);
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, []);

  const persistIndex = async (next: CustomSticker[]) => {
    try {
      await putAsset('custom-sticker-index', next.map((c) => ({ id: c.id, name: c.name })));
    } catch { /* ignore */ }
  };

  const insertEmoji = (emoji: string) => {
    onInsertEmoji(emoji);
    setRecents((prev) => {
      const next = [emoji, ...prev.filter((e) => e !== emoji)].slice(0, 28);
      try { localStorage.setItem('claw-recent-emojis', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  const sendStickerItem = async (item: StickerItem) => {
    const url = item.url ?? (item.emoji ? emojiStickerDataUrl(item.emoji, item.caption || item.name, item.hue ?? 210) : '');
    if (!url) return;
    const sha256 = await computeSha256(url);
    onSendSticker({
      type: 'sticker',
      url,
      name: item.name,
      sha256,
      visionDescription: item.caption || item.name,
      meaning: item.caption || item.name,
      keywords: ['sticker', item.name, item.emoji || ''].filter(Boolean),
      fileSizeLabel: 'Sticker',
      packName: item.packName,
      packCount: item.packCount,
    });
  };

  const myStickerItems = useMemo<StickerItem[]>(() => {
    const items: StickerItem[] = [];
    for (const s of savedManifest) {
      const key = `saved:${s.url}`;
      if (removedKeys.includes(key)) continue;
      items.push({ key, name: renames[key] || s.name, savedUrl: s.url, url: s.url, packName: renames[key] || s.name, packCount: 1 });
    }
    for (const c of customs) {
      const key = `custom:${c.id}`;
      if (removedKeys.includes(key)) continue;
      items.push({ key, name: renames[key] || c.name, url: c.url, customId: c.id, packName: renames[key] || c.name, packCount: 1 });
    }
    return items;
  }, [savedManifest, customs, removedKeys, renames]);

  const onlineItems = useMemo<StickerItem[]>(() =>
    ONLINE_PACKS.flatMap((pack) =>
      pack.stickers.map((st) => ({
        key: `online:${pack.name}:${st.emoji}`,
        name: st.caption,
        emoji: st.emoji,
        caption: st.caption,
        hue: pack.hue,
      }))
    ).filter((item) => !removedKeys.includes(item.key)),
  [removedKeys]);

  const startPress = (item: StickerItem) => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => setMenuFor(item), 450);
  };
  const cancelPress = () => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };

  const applyRename = async (item: StickerItem, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (item.customId) {
      const next = customs.map((c) => (c.id === item.customId ? { ...c, name: trimmed } : c));
      setCustoms(next);
      await persistIndex(next);
    }
    const nextRenames = { ...renames, [item.key]: trimmed };
    setRenames(nextRenames);
    try { localStorage.setItem('claw-sticker-renames', JSON.stringify(nextRenames)); } catch { /* ignore */ }
    setRenaming(null);
    setMenuFor(null);
    onNotify?.(`Renamed to "${trimmed}"`);
  };

  const applyRemove = async (item: StickerItem) => {
    if (item.customId) {
      const next = customs.filter((c) => c.id !== item.customId);
      setCustoms(next);
      await persistIndex(next);
      await deleteAsset(`custom-sticker-${item.customId}`).catch(() => undefined);
    }
    const nextRemoved = [...removedKeys, item.key];
    setRemovedKeys(nextRemoved);
    try { localStorage.setItem('claw-removed-stickers', JSON.stringify(nextRemoved)); } catch { /* ignore */ }
    setConfirmRemove(null);
    setMenuFor(null);
    onNotify?.(`"${item.name}" removed`);
  };

  const onUpload = async (file: File | undefined) => {
    if (!file) return;
    const id = `${Date.now()}`;
    const name = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'My sticker';
    try {
      await putAsset(`custom-sticker-${id}`, file);
    } catch { /* ignore */ }
    const entry = { id, name, url: URL.createObjectURL(file) };
    const next = [entry, ...customs];
    setCustoms(next);
    await persistIndex(next);
    onNotify?.(`"${name}" added to your stickers`);
  };

  const scrollToId = (id: string) => {
    const container = scrollRef.current;
    const el = container?.querySelector<HTMLElement>(`[data-section="${id}"]`);
    if (container && el) container.scrollTo({ top: el.offsetTop - 6, behavior: 'smooth' });
  };

  const allEmojisForSearch = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const c of CATEGORIES) for (const e of c.emojis.split(' ')) if (!seen.has(e)) { seen.add(e); out.push(e); }
    return out;
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return allEmojisForSearch.filter((e) => e.includes(q) || (EMOJI_NAMES[e] || '').includes(q));
  }, [query, allEmojisForSearch]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return Object.entries(EMOJI_NAMES).filter(([, n]) => n.includes(q)).slice(0, 5).map(([e]) => e);
  }, [query]);

  if (gifOpen) {
    return (
      <GifSearchPage
        onClose={() => setGifOpen(false)}
        onSend={(media) => { onSendSticker(media); setGifOpen(false); }}
      />
    );
  }

  if (storeOpen && !viewingPack) {
    return (
      <StickerStorePage
        packs={ONLINE_PACKS}
        added={addedPacks}
        onBack={() => setStoreOpen(false)}
        onAdd={addPack}
        onPreview={(pack) =>
          setViewingPack({
            name: pack.name,
            hue: pack.hue,
            items: pack.stickers.map((st) => ({
              key: `online:${pack.name}:${st.emoji}`,
              name: st.caption,
              emoji: st.emoji,
              caption: st.caption,
              hue: pack.hue,
            })),
          })
        }
      />
    );
  }

  if (viewingPack) {
    return (
      <StickerPackPage
        pack={viewingPack}
        onBack={() => setViewingPack(null)}
        onSend={(item) => { void sendStickerItem(item); setViewingPack(null); }}
      />
    );
  }

  return (
    <div className="claw-panel-in relative flex max-h-[54dvh] flex-col overflow-hidden rounded-md border border-border bg-background shadow-2xl">
      {/* Header row like the video: search, emoji, GIF, sticker, manage/close */}
      <div className="flex shrink-0 items-center gap-1 border-b border-border px-2 py-1.5">
        <button
          type="button"
          aria-label="Search emoji and stickers"
          aria-pressed={searchOpen}
          onClick={() => setSearchOpen((v) => !v)}
          className={`flex size-9 items-center justify-center rounded-full transition-colors active:scale-90 ${
            searchOpen ? 'bg-accent-soft text-accent' : 'text-muted hover:text-foreground'
          }`}
        >
          <Search className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Emoji"
          aria-pressed={mode === 'emoji'}
          onClick={() => setMode('emoji')}
          className={`flex size-9 items-center justify-center rounded-full text-[19px] transition-all active:scale-90 ${
            mode === 'emoji' ? 'bg-accent-soft' : 'opacity-60 hover:opacity-100'
          }`}
        >
          🙂 
        </button>
        <button
          type="button"
          aria-label="GIFs"
          onClick={() => setGifOpen(true)}
          className="flex h-9 items-center justify-center rounded-full px-2 text-[11px] font-bold tracking-wide text-muted transition-all hover:text-foreground active:scale-90"
        >
          GIF
        </button>
        <button
          type="button"
          aria-label="Stickers"
          aria-pressed={mode === 'stickers'}
          onClick={() => setMode('stickers')}
          className={`flex size-9 items-center justify-center rounded-full transition-all active:scale-90 ${
            mode === 'stickers' ? 'bg-accent-soft text-accent' : 'text-muted hover:text-foreground'
          }`}
        >
          <StickerIcon className="size-5" />
        </button>
        <span className="flex-1" />
        {mode === 'stickers' ? (
          <span className="pr-1 text-[12px] text-muted">Manage</span>
        ) : null}
        <button
          type="button"
          aria-label="Close emoji and stickers"
          onClick={onClose}
          className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground active:scale-90"
        >
          <X className="size-4" />
        </button>
      </div>

      {searchOpen ? (
        <div className="shrink-0 border-b border-border px-3 pb-2 pt-2.5">
          <div className="flex h-10 items-center gap-2 rounded-full bg-surface px-3">
            <Search className="size-4 shrink-0 text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={mode === 'emoji' ? 'Search emoji…' : 'Search stickers…'}
              className="h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted"
            />
            {query ? (
              <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="text-muted hover:text-foreground">
                <X className="size-4" />
              </button>
            ) : null}
          </div>
          {suggestions.length > 0 ? (
            <div className="claw-fade-up flex gap-1.5 overflow-x-auto pt-2">
              {suggestions.map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-label={`Suggestion ${e}`}
                  onClick={() => mode === 'emoji' ? insertEmoji(e) : setQuery(EMOJI_NAMES[e] || '')}
                  className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface text-[19px] active:scale-90"
                >
                  {e}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {mode === 'emoji' ? (
        <>
          <div ref={scrollRef} className="claw-scroll min-h-0 flex-1 overflow-y-auto">
            {query.trim() && searchOpen ? (
              <div className="p-2">
                {searchResults.length === 0 ? (
                  <p className="py-8 text-center text-[12.5px] text-muted">No emojis match “{query}”.</p>
                ) : (
                  <div className="grid grid-cols-8 gap-0.5">
                    {searchResults.map((emoji, i) => (
                      <button key={`${emoji}-${i}`} type="button" aria-label={`Insert ${emoji}`} onClick={() => insertEmoji(emoji)} className="flex h-11 items-center justify-center rounded-md text-[23px] transition-all hover:bg-surface active:scale-90">
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                {recents.length > 0 ? (
                  <section data-section="recents">
                    <p className="sticky top-0 z-10 flex items-center gap-1.5 bg-background/95 px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted backdrop-blur-sm">
                      <Clock className="size-3.5" /> Recents
                    </p>
                    <div className="grid grid-cols-8 gap-0.5 p-2 pt-1">
                      {recents.map((emoji, i) => (
                        <button key={`${emoji}-${i}`} type="button" aria-label={`Insert ${emoji}`} onClick={() => insertEmoji(emoji)} className="flex h-11 items-center justify-center rounded-md text-[23px] transition-all hover:bg-surface active:scale-90">
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </section>
                ) : null}
                {CATEGORIES.map((cat) => (
                  <section key={cat.id} data-section={cat.id}>
                    <p className="sticky top-0 z-10 bg-background/95 px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted backdrop-blur-sm">
                      {cat.label}
                    </p>
                    <div className="grid grid-cols-8 gap-0.5 p-2 pt-1">
                      {cat.emojis.split(' ').map((emoji, i) => (
                        <button key={`${emoji}-${i}`} type="button" aria-label={`Insert ${emoji}`} onClick={() => insertEmoji(emoji)} className="flex h-11 items-center justify-center rounded-md text-[23px] transition-all hover:bg-surface active:scale-90">
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </>
            )}
          </div>

          {/* Category rail */}
          <div className="no-scrollbar flex shrink-0 items-center gap-1 overflow-x-auto border-t border-border px-2 py-1.5">
            {recents.length > 0 ? (
              <button type="button" aria-label="Recents" onClick={() => scrollToId('recents')} className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface active:scale-90">
                <Clock className="size-[18px]" />
              </button>
            ) : null}
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-label={cat.label}
                  onClick={() => scrollToId(cat.id)}
                  className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted transition-all hover:bg-surface hover:text-foreground active:scale-90"
                >
                  <Icon className="size-[18px]" />
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div ref={scrollRef} className="claw-scroll relative min-h-0 flex-1 overflow-y-auto p-3">
            <input ref={uploadRef} type="file" accept="image/*" className="sr-only" aria-hidden tabIndex={-1} onChange={(e) => { void onUpload(e.target.files?.[0]); e.target.value = ''; }} />

            <section data-section="mine">
              <p className="sticky top-0 z-10 bg-background/95 pb-1.5 pt-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted backdrop-blur-sm">
                My stickers
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  aria-label="Create sticker from my phone"
                  onClick={() => uploadRef.current?.click()}
                  className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border text-muted transition-all hover:border-accent hover:text-accent active:scale-95"
                >
                  <Upload className="size-5" />
                  <span className="px-1 text-center text-[9px] font-medium leading-tight">Create sticker</span>
                </button>
                {myStickerItems.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-label={`Send sticker ${item.name}`}
                    onClick={() => void sendStickerItem(item)}
                    onPointerDown={() => startPress(item)}
                    onPointerUp={cancelPress}
                    onPointerLeave={cancelPress}
                    onPointerCancel={cancelPress}
                    onContextMenu={(e) => { e.preventDefault(); setMenuFor(item); }}
                    className="relative aspect-square overflow-hidden rounded-md bg-surface transition-transform active:scale-95"
                  >
                    {item.url ? (
                      <img src={item.url} alt={item.name} className="h-full w-full object-contain p-1" draggable={false} />
                    ) : null}
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/45 px-1 py-0.5 text-center text-[8.5px] font-medium text-white">
                      {item.name}
                    </span>
                  </button>
                ))}
              </div>
              {myStickerItems.length === 0 ? (
                <p className="pb-1 pt-2 text-center text-[11.5px] text-muted">
                  Long-press a sticker for Edit, Rename, Send or Remove.
                </p>
              ) : null}
            </section>

            {visiblePacks.length > 0 ? (
              <p className="mb-1 mt-4 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                <Sparkles className="size-3" /> Online sticker packs
              </p>
            ) : null}
            {visiblePacks.map((pack, packIdx) => (
              <section key={pack.name} data-section={`pack-${packIdx}`} className="mt-4">
                <button
                  type="button"
                  aria-label={`View ${pack.name} sticker pack`}
                  onClick={() => setViewingPack({
                    name: pack.name,
                    hue: pack.hue,
                    items: pack.stickers.map((st) => ({
                      key: `online:${pack.name}:${st.emoji}`,
                      name: st.caption,
                      emoji: st.emoji,
                      caption: st.caption,
                      hue: pack.hue,
                    })),
                  })}
                  className="sticky top-0 z-10 flex w-full items-center justify-between bg-background/95 pb-1.5 pt-0.5 text-left backdrop-blur-sm"
                >
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{pack.name}</span>
                  <span className="text-[10.5px] font-medium text-success">View pack</span>
                </button>
                <div className="grid grid-cols-4 gap-1.5">
                  {pack.stickers
                    .map((st) => ({ key: `online:${pack.name}:${st.emoji}`, name: st.caption, emoji: st.emoji, caption: st.caption, hue: pack.hue } as StickerItem))
                    .filter((item) => !removedKeys.includes(item.key))
                    .map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        aria-label={`Send ${item.caption} sticker`}
                        onClick={() => void sendStickerItem(item)}
                        onPointerDown={() => startPress(item)}
                        onPointerUp={cancelPress}
                        onPointerLeave={cancelPress}
                        onPointerCancel={cancelPress}
                        onContextMenu={(e) => { e.preventDefault(); setMenuFor(item); }}
                        className="relative aspect-square overflow-hidden rounded-md transition-transform active:scale-95"
                        style={{ background: `linear-gradient(135deg, hsl(${pack.hue} 85% 72%), hsl(${(pack.hue + 45) % 360} 85% 58%))` }}
                      >
                        <span className="flex h-full flex-col items-center justify-center gap-0.5 p-1">
                          <span className="text-[32px] leading-none">{item.emoji}</span>
                          <span className="w-full truncate text-center text-[8.5px] font-semibold text-black/70">{item.caption}</span>
                        </span>
                      </button>
                    ))}
                </div>
              </section>
            ))}

            <button
              type="button"
              onClick={() => setStoreOpen(true)}
              className="mt-5 w-full rounded-full border border-border py-2 text-[12.5px] font-medium text-accent transition-colors hover:bg-surface"
            >
              Browse more sticker packs
            </button>
          </div>

          {/* Pack tray rail */}
          <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-t border-border px-2 py-1.5">
            <button type="button" aria-label="My stickers" onClick={() => scrollToId('mine')} className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent active:scale-90">
              <StickerIcon className="size-[18px]" />
            </button>
            {visiblePacks.map((pack, i) => (
              <button
                key={pack.name}
                type="button"
                aria-label={pack.name}
                onClick={() => scrollToId(`pack-${i}`)}
                className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md text-[16px] transition-transform active:scale-90"
                style={{ background: `linear-gradient(135deg, hsl(${pack.hue} 85% 72%), hsl(${(pack.hue + 45) % 360} 85% 58%))` }}
              >
                {pack.stickers[0]?.emoji}
              </button>
            ))}
          </div>

          {/* Long-press context menu */}
          {menuFor ? (
            <>
              <div className="fixed inset-0 z-40" onClick={() => { setMenuFor(null); setRenaming(null); }} />
              <div className="claw-pop absolute bottom-16 right-2 z-50 w-44 overflow-hidden rounded-md border border-border bg-background p-1 shadow-2xl">
                {renaming === menuFor.key ? (
                  <div className="p-1.5">
                    <input
                      autoFocus
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') void applyRename(menuFor, renameDraft); }}
                      placeholder="Sticker name"
                      className="h-9 w-full rounded-md border border-border bg-surface px-2 text-[12.5px] outline-none focus:border-accent"
                    />
                    <div className="mt-1.5 flex gap-1.5">
                      <button type="button" onClick={() => void applyRename(menuFor, renameDraft)} className="flex-1 rounded-md bg-accent py-1.5 text-[12px] font-semibold text-accent-foreground">
                        Save
                      </button>
                      <button type="button" onClick={() => setRenaming(null)} className="flex-1 rounded-md border border-border py-1.5 text-[12px] text-muted">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button type="button" onClick={() => { setRenaming(menuFor.key); setRenameDraft(menuFor.name); }} className="flex w-full items-center rounded px-2.5 py-2 text-left text-[13px] hover:bg-surface">
                      ✎&ensp;Edit / Rename
                    </button>
                    <button type="button" onClick={() => { const item = menuFor; setMenuFor(null); void sendStickerItem(item); }} className="flex w-full items-center rounded px-2.5 py-2 text-left text-[13px] hover:bg-surface">
                      ➤&ensp;Send
                    </button>
                    <button type="button" onClick={() => { setConfirmRemove(menuFor); setMenuFor(null); }} className="flex w-full items-center rounded px-2.5 py-2 text-left text-[13px] text-danger hover:bg-surface">
                      🗑&ensp;Remove
                    </button>
                  </>
                )}
              </div>
            </>
          ) : null}

          {confirmRemove ? (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-5" onClick={() => setConfirmRemove(null)}>
              <div className="claw-fade-up w-full max-w-[300px] rounded-md border border-border bg-background p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <p className="text-[14px] font-semibold">Remove “{confirmRemove.name}” from your stickers?</p>
                <p className="mt-1 text-[12px] leading-snug text-muted">This sticker will be removed from your sticker tray.</p>
                <div className="mt-3 flex justify-end gap-2">
                  <button type="button" onClick={() => setConfirmRemove(null)} className="rounded-full px-3 py-1.5 text-[12.5px] text-muted hover:bg-surface">
                    Cancel
                  </button>
                  <button type="button" onClick={() => void applyRemove(confirmRemove)} className="rounded-full bg-danger px-3 py-1.5 text-[12.5px] font-semibold text-white">
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}


/* ------------------------------------------------------------------ */
/* Online sticker store — browse/download packs (like the video)     */
/* ------------------------------------------------------------------ */

function StickerStorePage({
  packs,
  added,
  onBack,
  onAdd,
  onPreview,
}: {
  packs: typeof ONLINE_PACKS;
  added: string[];
  onBack: () => void;
  onAdd: (name: string) => void;
  onPreview: (pack: (typeof ONLINE_PACKS)[number]) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 700);
    return () => window.clearTimeout(t);
  }, []);

  const visible = packs.filter((pack) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return pack.name.toLowerCase().includes(q) || pack.stickers.some((st) => st.caption.includes(q));
  });

  return (
    <div className="phone-overlay claw-page-in z-[65] flex flex-col bg-background">
      <header className="flex shrink-0 items-center gap-2 border-b border-border px-2 py-2.5">
        <button
          type="button"
          aria-label="Back"
          onClick={onBack}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
        >
          <ChevronLeft className="size-6" />
        </button>
        <span className="text-[16px] font-semibold">Online stickers</span>
      </header>

      <div className="shrink-0 px-4 pb-2 pt-3">
        <div className="flex h-10 items-center gap-2 rounded-full bg-surface px-3">
          <Search className="size-4 shrink-0 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sticker packs…"
            className="h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted"
          />
          {query ? (
            <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="text-muted hover:text-foreground">
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="claw-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-5">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 pt-1" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-md border border-border p-2.5">
                <div className="grid grid-cols-4 gap-1">
                  {[0, 1, 2, 3].map((j) => (
                    <span key={j} className="claw-shimmer aspect-square rounded-md" />
                  ))}
                </div>
                <span className="claw-shimmer mt-2.5 block h-3 w-3/5 rounded" />
                <span className="claw-shimmer mt-1.5 block h-8 w-full rounded-full" />
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <p className="py-14 text-center text-sm text-muted">No sticker packs match “{query}”.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 pt-1">
            {visible.map((pack, packIdx) => {
              const isAdded = added.includes(pack.name);
              return (
                <div
                  key={pack.name}
                  className="claw-tile-in rounded-md border border-border bg-surface/50 p-2.5"
                  style={{ animationDelay: `${packIdx * 60}ms` }}
                >
                  <button
                    type="button"
                    aria-label={`Preview ${pack.name} pack`}
                    onClick={() => onPreview(pack)}
                    className="block w-full text-left"
                  >
                    <span className="grid grid-cols-4 gap-1">
                      {pack.stickers.slice(0, 4).map((st) => (
                        <span
                          key={st.emoji}
                          className="flex aspect-square items-center justify-center rounded-md text-[22px]"
                          style={{ background: `linear-gradient(135deg, hsl(${pack.hue} 85% 72%), hsl(${(pack.hue + 45) % 360} 85% 58%))` }}
                        >
                          {st.emoji}
                        </span>
                      ))}
                    </span>
                    <span className="mt-2 block truncate text-[13px] font-semibold">{pack.name}</span>
                    <span className="block text-[10.5px] text-muted">{pack.stickers.length} stickers · Online</span>
                  </button>
                  <button
                    type="button"
                    disabled={isAdded}
                    aria-label={isAdded ? `${pack.name} added` : `Add ${pack.name}`}
                    onClick={() => onAdd(pack.name)}
                    className={`mt-2 flex w-full items-center justify-center gap-1 rounded-full py-1.5 text-[12px] font-semibold transition-all active:scale-[0.97] ${
                      isAdded ? 'bg-success/20 text-success' : 'bg-accent text-accent-foreground'
                    }`}
                  >
                    {isAdded ? 'Added ✓' : '+ Add pack'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* GIF search — full page with skeleton loading (like the video)     */
/* ------------------------------------------------------------------ */

function GifSearchPage({
  onClose,
  onSend,
}: {
  onClose: () => void;
  onSend: (media: MediaAttachment) => void;
}) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const t = window.setTimeout(() => {
      setDebouncedQuery(query);
      setLoading(false);
    }, 650);
    return () => window.clearTimeout(t);
  }, [query]);

  const results = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return GIF_TOPICS;
    return GIF_TOPICS.filter((t) => t.keywords.includes(q) || t.caption.includes(q) || q.split(' ').some((w) => w.length > 2 && t.keywords.includes(w)));
  }, [debouncedQuery]);

  const suggestions = useMemo(() => {
    const q = query.trim();
    if (!q) return ['Happy birthday', 'Happy dance', 'Love hearts', 'Funny cats'];
    return [`${q} happy`, `${q} dance`, `${q} cute`, `funny ${q.toLowerCase()}`];
  }, [query]);

  const sendGif = async (topic: (typeof GIF_TOPICS)[number]) => {
    const url = emojiStickerDataUrl(topic.emoji, topic.caption, topic.hue);
    const sha256 = await computeSha256(url);
    onSend({
      type: 'sticker',
      url,
      name: `${topic.caption} GIF`,
      sha256,
      visionDescription: `${topic.emoji} ${topic.caption}`,
      meaning: topic.caption,
      keywords: ['gif', ...topic.keywords.split(' ')],
      fileSizeLabel: 'GIF',
    });
  };

  return (
    <div className="phone-overlay claw-page-in z-[65] flex flex-col bg-background">
      <header className="flex shrink-0 items-center gap-2 px-2 py-2.5">
        <button
          type="button"
          aria-label="Back"
          onClick={onClose}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-foreground"
        >
          <ChevronLeft className="size-6" />
        </button>
        <div className="flex h-10 flex-1 items-center gap-2 rounded-full bg-surface px-3">
          <Search className="size-4 shrink-0 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search GIFs"
            className="h-full min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted"
          />
          {query ? (
            <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="text-muted hover:text-foreground">
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      </header>

      {suggestions.length > 0 ? (
        <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto px-4 pb-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setQuery(s.replace(/^(happy|funny)\s+/i, '').trim() || s)}
              className="shrink-0 rounded-full bg-surface px-3 py-1.5 text-[12px] text-foreground/80 transition-colors hover:bg-surface-2 active:scale-95"
            >
              {s}
            </button>
          ))}
        </div>
      ) : null}

      <div className="claw-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {loading ? (
          <div className="columns-3 gap-1.5" aria-hidden>
            {[150, 210, 120, 180, 140, 220, 130, 170, 200].map((h, i) => (
              <div key={i} className="claw-shimmer mb-1.5 break-inside-avoid rounded-md" style={{ height: h }} />
            ))}
          </div>
        ) : results.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted">No GIFs found for “{debouncedQuery}”.</p>
        ) : (
          <div className="columns-3 gap-1.5">
            {results.map((topic, i) => (
              <button
                key={`${topic.emoji}-${topic.caption}`}
                type="button"
                aria-label={`Send ${topic.caption} GIF`}
                onClick={() => void sendGif(topic)}
                className="claw-tile-in relative mb-1.5 block w-full break-inside-avoid overflow-hidden rounded-md transition-transform active:scale-[0.97]"
                style={{
                  aspectRatio: i % 3 === 0 ? '3/4' : i % 3 === 1 ? '1/1' : '4/3',
                  background: `linear-gradient(150deg, hsl(${topic.hue} 85% 68%), hsl(${(topic.hue + 50) % 360} 85% 55%))`,
                  animationDelay: `${Math.min(i, 12) * 45}ms`,
                }}
              >
                <span className="claw-gif-zoom flex h-full flex-col items-center justify-center gap-1 p-2">
                  <span className="text-[44px] leading-none">{topic.emoji}</span>
                  <span className="text-[10px] font-semibold text-black/65">{topic.caption}</span>
                </span>
                <span className="absolute bottom-1 right-1 rounded bg-black/50 px-1 py-px text-[8px] font-bold text-white">GIF</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sticker pack view — full page like the video                      */
/* ------------------------------------------------------------------ */

function StickerPackPage({
  pack,
  onBack,
  onSend,
}: {
  pack: { name: string; hue: number; items: StickerItem[] };
  onBack: () => void;
  onSend: (item: StickerItem) => void;
}) {
  const { wallpaper } = useAppearance();
  const [active, setActive] = useState(0);
  const current = pack.items[active];

  return (
    <div className="phone-overlay claw-page-in z-[65] flex flex-col bg-background">
      <header className="flex shrink-0 items-center gap-2 bg-success px-2 py-2.5 text-[#0b141a]">
        <button
          type="button"
          aria-label="Back"
          onClick={onBack}
          className="flex size-9 items-center justify-center rounded-full transition-colors hover:bg-black/10 active:scale-90"
        >
          <ChevronLeft className="size-6" />
        </button>
        <span className="text-[16px] font-semibold">View sticker pack</span>
        <span className="ml-auto pr-2 text-[12px] font-medium opacity-70">{pack.items.length} stickers</span>
      </header>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden"
        style={
          wallpaper
            ? { backgroundImage: `url("${wallpaper.url}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
            : undefined
        }
      >
        <div className="absolute inset-0 bg-black/35" aria-hidden />
        {current ? (
          <button
            type="button"
            aria-label={`Send ${current.name}`}
            onClick={() => onSend(current)}
            className="claw-pop relative flex flex-col items-center gap-2 transition-transform active:scale-95"
          >
            {current.url ? (
              <img src={current.url} alt={current.name} className="max-h-[42dvh] w-auto max-w-[78vw] object-contain" draggable={false} />
            ) : (
              <span
                className="flex size-44 items-center justify-center rounded-2xl text-[96px] shadow-2xl"
                style={{ background: `linear-gradient(135deg, hsl(${pack.hue} 85% 72%), hsl(${(pack.hue + 45) % 360} 85% 58%))` }}
              >
                {current.emoji}
              </span>
            )}
            <span className="rounded-full bg-black/55 px-3 py-1 text-[12px] font-medium text-white">
              Tap to send · {current.name}
            </span>
          </button>
        ) : null}
      </div>

      <div className="claw-scroll max-h-[34%] shrink-0 overflow-y-auto border-t border-border p-2.5">
        <p className="pb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{pack.name}</p>
        <div className="grid grid-cols-4 gap-1.5">
          {pack.items.map((item, i) => (
            <button
              key={item.key}
              type="button"
              aria-label={`Preview ${item.name}`}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              className={`aspect-square overflow-hidden rounded-md transition-all active:scale-95 ${
                i === active ? 'ring-2 ring-success' : 'ring-1 ring-border'
              }`}
              style={
                item.url
                  ? undefined
                  : { background: `linear-gradient(135deg, hsl(${pack.hue} 85% 72%), hsl(${(pack.hue + 45) % 360} 85% 58%))` }
              }
            >
              {item.url ? (
                <img src={item.url} alt={item.name} className="h-full w-full object-contain p-1" draggable={false} />
              ) : (
                <span className="flex h-full items-center justify-center text-[34px]">{item.emoji}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
