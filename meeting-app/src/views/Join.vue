<template>
  <div class="meeting-root flex items-center justify-center">
    <a-card style="width: 420px">
      <template #title>加入房间</template>
      <a-form :model="form" layout="vertical" @finish="onJoin">
        <a-form-item label="房间号" name="roomId" :rules="[{ required: true, message: '请输入房间号' }]"><a-input v-model:value="form.roomId" /></a-form-item>
        <a-form-item label="昵称" name="nick" :rules="[{ required: true, message: '请输入昵称' }]"><a-input v-model:value="form.nick" /></a-form-item>
        <a-form-item>
          <a-button type="primary" html-type="submit" block>进入</a-button>
        </a-form-item>
      </a-form>
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const form = reactive({ roomId: '', nick: '' })

function onJoin() {
  router.push(`/room/${encodeURIComponent(form.roomId)}?nick=${encodeURIComponent(form.nick)}`)
}
</script>