import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { once } from 'node:events'
export async function launch() {
  const child = spawn(process.execPath, ['src/server.js'], {
    env: { ...process.env, PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  for await (const msg of createInterface({ input: child.stdout })) {
    if (msg.startsWith('ExcelGate '))
      return {
        url: msg.split(' ')[1],
        close: async () => {
          child.kill()
          await once(child, 'exit')
        },
      }
  }
  throw Error('Startup failed')
}
