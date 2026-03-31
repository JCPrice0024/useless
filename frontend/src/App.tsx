import { useState } from 'react'
import { useTerminal } from './hooks/useTerminal'

export default function App() {
  const { lines, pwd, connected, sendCommand, addLine, clearLines } = useTerminal()
  const [input, setInput] = useState('')

  function handleSubmit() {
    const cmd = input.trim()
    if (!cmd) return


    // Echo the command into output so user can see what they typed
    if (cmd === "clear") {
      clearLines()
    }
    addLine(pwd + '\n$ ' + cmd, 'cmd')
    sendCommand(cmd)
    setInput('')
  }

  return (
    <div className=''>
      <div style={{ width: 600 }}>

        {/* TODO: render lines here */}
        <pre style={{ marginBottom: 8, color: connected ? 'lime' : 'red' }}>
          {connected ? 'connected' : 'connecting...'}
        </pre>

        {lines.map(line => (
          <pre key={line.id} style={{ color: line.type === 'error' ? 'red' : 'lime' }}>
            {line.text}
          </pre>
        ))}

        {/* Prompt + input */}
        <div>
          <span>{pwd}</span>
          <br />
          <span>$ </span>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            style={{ background: 'transparent', border: 'none', outline: 'none', color: 'lime', fontFamily: 'monospace', fontSize: 14 }}
          />
        </div>

      </div>
    </div>
  )
}
