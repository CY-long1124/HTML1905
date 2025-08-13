import QNRTC, { QNLocalAudioTrack, QNLocalVideoTrack } from 'qnweb-rtc'
import { useRoomStore } from './store'
import type { Participant } from './store'

interface MountCallbacks {
  mountParticipant: (uid: string, elId: string) => void
  mountScreen: (elId: string) => void
}

class RtcService {
  private localAudio?: QNLocalAudioTrack
  private localVideo?: QNLocalVideoTrack
  private localScreenVideo?: QNLocalVideoTrack

  private store = useRoomStore()

  constructor() {}

  async join(_roomId: string, nick: string) {
    const uid = String(Math.floor(Math.random() * 1e6))
    this.store.setMe({ uid, name: nick, isLocal: true, audioEnabled: true, videoEnabled: true })
    if (!this.store.hostUid) this.store.setHost(uid)

    try {
      await (QNRTC as any).createClient({ mode: 'rtc' })
    } catch (e) {
      console.warn('QNRTC createClient skipped in scaffold env', e)
    }

    await this.ensureLocalTracks()

    this.store.upsertParticipant(this.toParticipant(uid, nick, true))
  }

  private toParticipant(uid: string, name: string, isLocal = false): Participant {
    return { uid, name, isLocal, audioEnabled: true, videoEnabled: true }
  }

  mountVideos(_cbs: MountCallbacks) {}

  attachTrackToElement(_uid: string, el: HTMLVideoElement) { el.srcObject = el.srcObject || new MediaStream() }
  attachScreenToElement(el: HTMLVideoElement) { el.srcObject = el.srcObject || new MediaStream() }

  async ensureLocalTracks() {
    if (!this.localAudio || !this.localVideo) {
      try {
        const tracks = await (QNRTC as any).createMicrophoneAndCameraTracks?.()
        if (Array.isArray(tracks)) {
          this.localAudio = tracks[0]
          this.localVideo = tracks[1]
        }
      } catch (e) { console.warn('create local tracks skipped', e) }
    }
  }

  async toggleLocalAudio() { this.store.me.audioEnabled = !this.store.me.audioEnabled }
  async toggleLocalVideo() { this.store.me.videoEnabled = !this.store.me.videoEnabled }

  async toggleScreenShare() {
    if (this.store.screenSharerUid && this.store.screenSharerUid !== this.store.me.uid) return
    if (!this.store.screenSharerUid) {
      try {
        const res = await (QNRTC as any).createScreenVideoTrack?.()
        this.localScreenVideo = res
        this.store.setScreenSharer(this.store.me.uid)
        this.store.me.isScreen = true
      } catch (e) { console.warn('start screen share skipped', e); this.store.setScreenSharer(this.store.me.uid); this.store.me.isScreen = true }
    } else {
      try { await (this.localScreenVideo as any)?.stop?.() } catch {}
      this.localScreenVideo = undefined
      this.store.setScreenSharer('')
      this.store.me.isScreen = false
    }
  }

  confirmReplaceShare(resolver: (ok: boolean) => void) { resolver(true) }

  controlRemoteAudio(uid: string, enable: boolean) {
    const p = this.store.participants.find(p => p.uid === uid)
    if (p) p.audioEnabled = enable
  }
  controlRemoteVideo(uid: string, enable: boolean) {
    const p = this.store.participants.find(p => p.uid === uid)
    if (p) p.videoEnabled = enable
  }
  muteAllExceptMe() { this.store.participants.forEach(p => { if (!p.isLocal) p.audioEnabled = false }) }

  async leave() { this.destroy() }
  destroy() { this.store.$reset?.() }
}

let singleton: RtcService | null = null
export function useRtc() { if (!singleton) singleton = new RtcService(); return singleton }