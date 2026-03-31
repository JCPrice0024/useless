import { useEffect, useRef, useState } from 'react'
import { useTerminal } from './hooks/useTerminal'

export default function App() {
  const { lines, pwd, connected, sendCommand, addLine, clearLines } = useTerminal()
  const [input, setInput] = useState('')

  function handleSubmit(isTab: boolean = false) {
    const cmd = input.trim()

    if (isTab) {
      sendCommand("_____tab_____12345")
      return
    }
    if (!cmd) return


    // Echo the command into output so user can see what they typed
    if (cmd === "clear") {
      clearLines()
    } else {
      sendCommand(cmd)
    }
    
    addLine(pwd + '\n$ ' + cmd, 'cmd')
    
    setInput('')
  }
  
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [lines]);

    // <style>
    //   * { box-sizing: border-box; margin: 0; padding: 0; }
    //   body { background: #0d0d0d; color: #00ff41; font-family: 'Courier New', monospace; }
    // </style>

  return (
    <div className='h-[100vh] w-full flex p-36'>
      <div className='bg-[#0d0d0d] text-[#00ff41] h-[50%] w-[50%] p-4 overflow-y-auto'>

        {/* TODO: render lines here */}
        <pre style={{ marginBottom: 8, color: connected ? 'lime' : 'red' }}>
          {connected ? 'connected' : 'not cool bro...'}
        </pre>

        {lines.map(line => {
        if (line.text.includes("websocket error") || line.text.includes("disconnected")) {
          return
        }
        return (
          <pre key={line.id} style={{ color: line.type === 'error' ? 'red' : 'lime' }}>
            {line.text}
          </pre>
        )
        })}

        {/* Prompt + input */}
        <div ref={bottomRef}>
          <span>{pwd}</span>
          <br />
          <div className="flex gap-1">
            <span>$</span>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  handleSubmit()
                }

                if (e.key === 'Tab') {
                  handleSubmit(true)
                }
              }}
            
              autoFocus
              autoComplete="off"
              spellCheck={false}
              className="bg-transparent border-none outline-none text-lime-400 font-mono text-sm w-full"
            />
          </div>
        </div>

      </div>
    </div>
  )
}
