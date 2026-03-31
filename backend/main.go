package main

import (
	"bufio"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"runtime"
	"strings"

	"github.com/gorilla/websocket"
)

const sentinel = "__DONE__"

var gitBashPaths = []string{
	`C:\Program Files\Git\bin\bash.exe`,
	`C:\Program Files (x86)\Git\bin\bash.exe`,
}

func findShell() string {
	if runtime.GOOS != "windows" {
		return "bash"
	}
	for _, p := range gitBashPaths {
		if _, err := os.Stat(p); err == nil {
			return p
		}
	}
	return "cmd.exe"
}

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

func handleSession(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("upgrade error:", err)
		return
	}
	defer conn.Close()

	shell := findShell()

	// homeDir, err := os.UserHomeDir()
	// if err != nil {
	// 	homeDir = "."
	// }

	cmd := exec.Command(shell)
	// cmd.Dir = homeDir

	stdin, err := cmd.StdinPipe()
	if err != nil {
		log.Println("stdin pipe error:", err)
		return
	}
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		log.Println("stdout pipe error:", err)
		return
	}
	cmd.Stderr = cmd.Stdout

	if err := cmd.Start(); err != nil {
		log.Println("shell start error:", err)
		conn.WriteMessage(websocket.TextMessage, []byte("ERROR: "+err.Error()))
		return
	}
	defer cmd.Process.Kill()

	reader := bufio.NewReader(stdout)

	// Read initial pwd on connect
	io.WriteString(stdin, "echo "+sentinel+"__PWD__$PWD\n")
	for {
		line, err := reader.ReadString('\n')
		if err != nil {
			break
		}
		trimmed := strings.TrimRight(line, "\r\n")
		if strings.HasPrefix(trimmed, sentinel+"__PWD__") {
			pwd := strings.TrimPrefix(trimmed, sentinel+"__PWD__")
			conn.WriteMessage(websocket.TextMessage, []byte("PWD:"+pwd+"\n"))
			break
		}
	}

	// Main command loop
	for {
		_, msg, err := conn.ReadMessage()
		if err != nil {
			log.Println("ws closed:", err)
			return
		}

		input := strings.TrimSpace(string(msg))
		if input == "" {
			continue
		}

		_, err = io.WriteString(stdin, input+"\necho "+sentinel+"__PWD__$PWD\n")
		if err != nil {
			log.Println("stdin write error:", err)
			return
		}

		var output strings.Builder
		var pwd string
		for {
			line, err := reader.ReadString('\n')
			if err != nil {
				log.Println("stdout read error:", err)

				conn.WriteMessage(websocket.TextMessage, []byte("PWD:"+pwd+"\n"+"You think you're funny? Screw you 🖕"))

				return
			}

			if strings.Contains(line, "_____tab_____12345") {
				output.WriteString("lil pup thinks tab works on this 😭")
				break
			}

			trimmed := strings.TrimRight(line, "\r\n")
			if strings.HasPrefix(trimmed, sentinel+"__PWD__") {
				pwd = strings.TrimPrefix(trimmed, sentinel+"__PWD__")
				break
			}
			if strings.Contains(trimmed, sentinel) {
				continue
			}
			output.WriteString(line)
		}

		conn.WriteMessage(websocket.TextMessage, []byte("PWD:"+pwd+"\n"+output.String()))
	}
}

func main() {
	port := "7777"
	http.Handle("/", http.FileServer(http.Dir("../frontend/dist")))
	http.HandleFunc("/ws", handleSession)
	fmt.Printf("backend running on http://localhost:%s\n", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}
