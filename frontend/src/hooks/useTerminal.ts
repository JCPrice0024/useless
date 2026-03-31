import { useEffect, useRef, useState, useCallback } from 'react'

export type LineType = 'cmd' | 'output' | 'error'

export interface Line {
  id: number
  text: string
  type: LineType
}

export interface TerminalState {
  // All output lines to render
  lines: Line[]
  // Current working directory (already shortened, ~ substituted)
  pwd: string
  // Whether the WebSocket is open
  connected: boolean
  // Send a command string to the shell
  sendCommand: (cmd: string) => void
  // Append a line directly to output (useful for client-side messages)
  addLine: (text: string, type: LineType) => void
  // Clear all output lines
  clearLines: () => void
}

let _id = 0

export function useTerminal(): TerminalState {
  const [lines, setLines] = useState<Line[]>([])
  const [pwd, setPwd] = useState('~')
  const [connected, setConnected] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)

  const addLine = useCallback((text: string, type: LineType) => {
    if (!text.trim()) return
    setLines(prev => [...prev, { id: _id++, text, type }])
  }, [])

  const clearLines = useCallback(() => setLines([]), [])

  // Shorten home directory to ~ like a real shell prompt
  function shortenPwd(raw: string): string {
    const homePattern = /\/home\/[^/]+|\/Users\/[^/]+|C:\\Users\\[^\\]+/
    const match = raw.match(homePattern)
    if (match) return raw.replace(match[0], '~')
    return raw
  }

  useEffect(() => {
    const ws = new WebSocket(`ws://${window.location.host}/ws`)
    wsRef.current = ws

    ws.onopen = () => setConnected(true)
    ws.onclose = () => {
      setConnected(false)
      addLine('disconnected', 'error')
    }
    ws.onerror = () => addLine('websocket error', 'error')

    ws.onmessage = (e: MessageEvent<string>) => {
      const raw = e.data
      const linesList = raw.split('\n')

      // Every message from the server starts with PWD:<path>
      if (linesList[0].startsWith('PWD:')) {
        setPwd(shortenPwd(linesList[0].slice(4)))
        const rest = linesList.slice(1).join('\n').trimEnd()
        if (rest) addLine(rest, 'output')
      } else {
        addLine(raw, 'output')
      }
    }

    return () => ws.close()
  }, [addLine])

  const sendCommand = useCallback((cmd: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return
    wsRef.current.send(cmd)
  }, [])

  return { lines, pwd, connected, sendCommand, addLine, clearLines }
}
