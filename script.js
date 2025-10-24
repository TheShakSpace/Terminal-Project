const input = document.getElementById("command-input");
const output = document.getElementById("output");
const info = document.getElementById("info-content");

let commands = {};

async function loadCommands() {
  try {
    const response = await fetch('commands.json');
    commands = await response.json();
  } catch (error) {
    console.error('Failed to load commands:', error);
    // Fallback to basic commands
    commands = {
      help: {
        response: "Available commands: help, clear, ls, pwd",
        info: "Use <code>help</code> to see available commands."
      },
      clear: {
        response: "",
        info: "Clears the terminal screen."
      }
    };
  }
}

function replacePlaceholders(text, args) {
  if (!args || args.length === 0) return text;
  let result = text;
  const placeholders = text.match(/\{([^}]+)\}/g);
  if (placeholders) {
    placeholders.forEach((placeholder, index) => {
      const key = placeholder.slice(1, -1);
      if (key === 'basename' && args[index]) {
        // Extract basename from filename (remove extension)
        const basename = args[index].replace(/\.[^.]+$/, '');
        result = result.replace(placeholder, basename);
      } else if (args[index] !== undefined) {
        result = result.replace(placeholder, args[index]);
      }
    });
  }
  return result;
}

function runCommand(cmd) {
  const trimmedCmd = cmd.trim();
  if (trimmedCmd === "") return;

  // Clear screen
  if (trimmedCmd === "clear") {
    output.innerHTML = "";
    info.innerHTML = "<p>Screen cleared.</p>";
    return;
  }

  // Parse command and arguments
  const parts = trimmedCmd.split(/\s+/);
  const baseCommand = parts[0].toLowerCase();
  const args = parts.slice(1);

  let data = null;

  // If there are arguments, try to find specific command patterns first
  if (args.length > 0) {
    // Try exact match
    data = commands[trimmedCmd.toLowerCase()];

    // Try patterns with placeholders
    if (!data) {
      for (const key in commands) {
        if (key.startsWith(baseCommand + ' ') && key.includes('[') && key.includes(']')) {
          // Simple pattern matching: replace [placeholder] with args
          const keyParts = key.split(/\s+/);
          if (keyParts.length === parts.length) {
            let match = true;
            for (let i = 1; i < keyParts.length; i++) {
              if (keyParts[i].startsWith('[') && keyParts[i].endsWith(']')) {
                // Placeholder, can match
              } else if (keyParts[i] !== parts[i]) {
                match = false;
                break;
              }
            }
            if (match) {
              data = commands[key];
              break;
            }
          }
        }
      }
    }
  }

  // If no specific match or no args, try base command
  if (!data) {
    data = commands[baseCommand];
  }

  // If still no match, try other patterns
  if (!data) {
    for (const key in commands) {
      if (key.startsWith(baseCommand + ' ') && key.includes('[') && key.includes(']')) {
        data = commands[key];
        break;
      }
    }
  }

  const response = data ? replacePlaceholders(data.response, args) : `zsh: command not found: ${baseCommand}`;
  const commandInfo = data ? replacePlaceholders(data.info, args) : "Type <code>help</code> to see available commands.";

  // Display result in terminal
  const html = `<div><span class="prompt">shakshi@macbook ~ %</span> ${trimmedCmd}</div>
  <div>${response.replace(/\n/g, '<br>')}</div><br>`;
  output.innerHTML += html;
  output.scrollTop = output.scrollHeight;

  // Update info panel
  info.innerHTML = `<p>${commandInfo}</p>`;
}

// Load commands when page loads
loadCommands();

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    runCommand(input.value);
    input.value = "";
  }
});
