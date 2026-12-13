import type { Chat } from '../types';

export const CLAW_CHAT_ID = 'clawlink-ai';

export function buildClawChat(): Chat {
  const now = Date.now();
  return {
    id: CLAW_CHAT_ID,
    name: 'Clawlink',
    phone: 'AI assistant',
    handle: '@clawlink',
    about: 'Always here. Catch up, search your media, or draft a reply.',
    isGroup: false,
    isAi: true,
    kind: 'private',
    avatarColor: '#0a84ff',
    unread: 0,
    pinned: true,
    aiEnabled: true,
    aiMode: 'AI agent',
    permission: 'Trusted',
    tags: [],
    notes: '',
    messages: [],
  };
}
