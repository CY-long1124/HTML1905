import { defineStore } from 'pinia'

export interface Participant {
  uid: string
  name: string
  isLocal: boolean
  audioEnabled: boolean
  videoEnabled: boolean
  isScreen?: boolean
}

export interface ChatMessage { id: string; sender: string; text: string }

export const useRoomStore = defineStore('room', {
  state: () => ({
    me: { uid: '', name: '', isLocal: true, audioEnabled: true, videoEnabled: true } as Participant,
    participants: [] as Participant[],
    hostUid: '' as string,
    screenSharerUid: '' as string,
    messages: [] as ChatMessage[],
    onLayoutChange: null as null | ((isScreen: boolean) => void),
  }),
  getters: {
    isHost(state) { return state.me.uid && state.hostUid === state.me.uid },
  },
  actions: {
    setMe(p: Participant) { this.me = p },
    upsertParticipant(p: Participant) {
      const idx = this.participants.findIndex(x => x.uid === p.uid)
      if (idx >= 0) this.participants[idx] = { ...this.participants[idx], ...p }
      else this.participants.push(p)
    },
    removeParticipant(uid: string) { this.participants = this.participants.filter(p => p.uid !== uid) },
    setHost(uid: string) { this.hostUid = uid },
    setScreenSharer(uid: string) {
      this.screenSharerUid = uid
      if (this.onLayoutChange) this.onLayoutChange(Boolean(uid))
    },
    addMessage(m: Omit<ChatMessage, 'id'>) { this.messages.push({ id: String(Date.now() + Math.random()), ...m }) },
  }
})