<template>
  <div class="meeting-root" v-if="ready">
    <div v-if="!ui.isScreenSharingLayout" class="flex" style="height: calc(100% - 64px)">
      <div class="flex-1">
        <div class="video-grid">
          <div v-for="p in participants" :key="p.uid" class="video-tile">
            <video :id="`video-${p.uid}`" autoplay playsinline :muted="p.isLocal" style="width:100%;height:100%"></video>
            <div class="video-name">{{ p.name }}<span v-if="p.isScreen">（共享）</span></div>
          </div>
        </div>
      </div>
      <div v-if="sidebar.visible" class="sidebar">
        <a-tabs v-model:activeKey="sidebar.tab" style="height:100%">
          <a-tab-pane key="chat" tab="聊天">
            <div style="height:calc(100% - 48px); overflow:auto; padding:8px">
              <div v-for="m in messages" :key="m.id">{{ m.sender }}：{{ m.text }}</div>
            </div>
            <div class="flex gap-8" style="padding:8px">
              <a-input v-model:value="chatInput" @pressEnter="sendChat" placeholder="输入消息..." />
              <a-button type="primary" @click="sendChat">发送</a-button>
            </div>
          </a-tab-pane>
          <a-tab-pane key="members" tab="成员">
            <a-list :data-source="participants" :split="false">
              <template #renderItem="{ item }">
                <a-list-item>
                  <div class="flex items-center justify-between" style="width:100%">
                    <div>{{ item.name }}</div>
                    <div class="flex gap-8">
                      <a-tooltip title="麦克风"><a-button size="small" :type="item.audioEnabled ? 'default' : 'dashed'" @click="toggleRemoteAudio(item)" :disabled="!isHost || item.isLocal">{{ item.audioEnabled ? '关麦' : '开麦' }}</a-button></a-tooltip>
                      <a-tooltip title="摄像头"><a-button size="small" :type="item.videoEnabled ? 'default' : 'dashed'" @click="toggleRemoteVideo(item)" :disabled="!isHost || item.isLocal">{{ item.videoEnabled ? '关摄' : '开摄' }}</a-button></a-tooltip>
                    </div>
                  </div>
                </a-list-item>
              </template>
            </a-list>
            <div v-if="isHost" style="padding:8px"><a-button danger block @click="muteAll">一键全员闭麦</a-button></div>
          </a-tab-pane>
        </a-tabs>
      </div>
    </div>

    <div v-else class="screen-share-layout">
      <div class="screen-strip">
        <div v-for="p in participants" :key="p.uid" class="video-tile" style="flex:0 0 200px; height:120px;">
          <video :id="`strip-${p.uid}`" autoplay playsinline :muted="p.isLocal" style="width:100%;height:100%"></video>
          <div class="video-name">{{ p.name }}</div>
        </div>
      </div>
      <div class="screen-main">
        <video id="screen-main" autoplay playsinline style="width:100%;height:100%"></video>
      </div>
      <div v-if="sidebar.visible" class="sidebar"></div>
    </div>

    <div class="control-bar flex items-center gap-12" style="padding: 0 12px">
      <a-button :type="my.audioEnabled ? 'primary' : 'default'" @click="toggleMic">{{ my.audioEnabled ? '麦克风开' : '麦克风关' }}</a-button>
      <a-button :type="my.videoEnabled ? 'primary' : 'default'" @click="toggleCam">{{ my.videoEnabled ? '摄像头开' : '摄像头关' }}</a-button>
      <a-button @click="toggleFull">全屏</a-button>
      <a-button :type="my.isScreen ? 'primary' : 'default'" @click="onShare">屏幕共享</a-button>
      <a-button @click="openChat">聊天</a-button>
      <a-button @click="openMembers">成员</a-button>
      <div class="flex-1"></div>
      <a-button danger @click="leave">退出会议</a-button>
    </div>
  </div>
  <div v-else class="meeting-root flex items-center justify-center"><a-spin />连接中...</div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import screenfull from 'screenfull'
import { useRtc } from '../ws/rtc'
import { useRoomStore } from '../ws/store'

const route = useRoute()
const router = useRouter()
const nick = (route.query.nick as string) || '用户'
const roomId = route.params.roomId as string

const ready = ref(false)
const rtc = useRtc()
const store = useRoomStore()

const ui = reactive({ isScreenSharingLayout: false })
const sidebar = reactive({ visible: false, tab: 'chat' as 'chat' | 'members' })

const chatInput = ref('')
const messages = store.messages

const participants = computed(() => store.participants)
const my = computed(() => store.me)
const isHost = computed(() => store.isHost)

function openChat() { sidebar.visible = true; sidebar.tab = 'chat' }
function openMembers() { sidebar.visible = true; sidebar.tab = 'members' }

async function toggleMic() { await rtc.toggleLocalAudio() }
async function toggleCam() { await rtc.toggleLocalVideo() }
function toggleFull() { if (screenfull.isEnabled) screenfull.toggle() }

async function onShare() {
    if (store.screenSharerUid && store.screenSharerUid !== store.me.uid) {
    await new Promise<boolean>((resolve) => {
      ;(window as any).$confirm?.({})
      rtc.confirmReplaceShare(resolve)
    })
  }
  await rtc.toggleScreenShare()
 }

function sendChat() { if (!chatInput.value) return; store.addMessage({ text: chatInput.value, sender: my.value.name }); chatInput.value = '' }

function toggleRemoteAudio(u: any) { rtc.controlRemoteAudio(u.uid, !u.audioEnabled) }
function toggleRemoteVideo(u: any) { rtc.controlRemoteVideo(u.uid, !u.videoEnabled) }
function muteAll() { rtc.muteAllExceptMe() }

async function leave() { await rtc.leave(); router.replace('/join') }

onMounted(async () => {
  await rtc.join(roomId, nick)
  ready.value = true
  rtc.mountVideos({
    mountParticipant(uid, elId) {
      const el = document.getElementById(elId) as HTMLVideoElement | null
      if (el) rtc.attachTrackToElement(uid, el)
    },
    mountScreen(elId) {
      const el = document.getElementById(elId) as HTMLVideoElement | null
      if (el) rtc.attachScreenToElement(el)
    },
  })

  store.onLayoutChange = (isScreen) => { ui.isScreenSharingLayout = isScreen }
})

onUnmounted(() => rtc.destroy())
</script>