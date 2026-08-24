import { exec, spawn } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import { ipcMain } from 'electron';

const TEMP_DIR = path.join(os.tmpdir(), 'snooze');
let detectedPythonCommand = 'python';

// Ensure temp directory exists
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

export function setupPythonSandbox() {
  // Check Python availability
  ipcMain.handle('python:check', async () => {
    return new Promise((resolve) => {
      exec('python3 --version', (error, stdout, stderr) => {
        if (error) {
          exec('python --version', (err2, stdout2) => {
            if (err2) {
              resolve({ available: false, version: null, command: null });
            } else {
              detectedPythonCommand = 'python';
              resolve({ available: true, version: stdout2.trim(), command: 'python' });
            }
          });
        } else {
          detectedPythonCommand = 'python3';
          resolve({ available: true, version: stdout.trim(), command: 'python3' });
        }
      });
    });
  });

  // Install required libraries
  ipcMain.handle('python:install-deps', async (_, libraries: string[]) => {
    return new Promise((resolve) => {
      // Use detected command to find pip
      const pipCmd = detectedPythonCommand === 'python3' 
        ? `pip3 install ${libraries.join(' ')} --quiet`
        : `pip install ${libraries.join(' ')} --quiet`;
        
      exec(pipCmd, (error, stdout, stderr) => {
        resolve({ success: !error, output: stdout + stderr });
      });
    });
  });

  // Execute Python script
  ipcMain.handle('python:execute', async (event, script: string, outputFilename: string) => {
    const outputPath = path.join(TEMP_DIR, outputFilename);
    const scriptPath = path.join(TEMP_DIR, `script_${Date.now()}.py`);
    
    // Replace placeholder with actual output path (forward slashes for Python compatibility)
    const finalScript = script.replace(/__OUTPUT_PATH__/g, outputPath.replace(/\\/g, '/'));
    
    // Write script to temp file
    fs.writeFileSync(scriptPath, finalScript, 'utf-8');
    
    return new Promise((resolve) => {
      const pyProcess = spawn(detectedPythonCommand, [scriptPath], {
        cwd: TEMP_DIR,
        env: { ...process.env }
      });
      
      let stdout = '';
      let stderr = '';
      
      pyProcess.stdout.on('data', (data: any) => {
        const str = data.toString();
        stdout += str;
        event.sender.send('python:log', { type: 'stdout', message: str });
      });
      
      pyProcess.stderr.on('data', (data: any) => {
        const str = data.toString();
        stderr += str;
        event.sender.send('python:log', { type: 'stderr', message: str });
      });
      
      pyProcess.on('close', (code: number | null) => {
        // Clean up script file
        try { fs.unlinkSync(scriptPath); } catch {}
        
        if (code === 0 && fs.existsSync(outputPath)) {
          // Read image as base64
          const imageBuffer = fs.readFileSync(outputPath);
          const base64 = imageBuffer.toString('base64');
          const mimeType = outputPath.endsWith('.png') ? 'image/png' : 
                           outputPath.endsWith('.pdf') ? 'application/pdf' : 
                           outputPath.endsWith('.svg') ? 'image/svg+xml' : 'image/png';
          
          resolve({
            success: true,
            imageData: `data:${mimeType};base64,${base64}`,
            outputPath,
            stdout,
            stderr
          });
        } else {
          resolve({
            success: false,
            error: stderr || `Process exited with code ${code}`,
            stdout,
            stderr
          });
        }
      });
      
      // 60 second timeout
      setTimeout(() => {
        try {
          pyProcess.kill();
        } catch {}
        resolve({ success: false, error: 'Script execution timed out (60s limit)' });
      }, 60000);
    });
  });

  // Get image from path
  ipcMain.handle('python:get-image', async (_, imagePath: string) => {
    if (fs.existsSync(imagePath)) {
      const buffer = fs.readFileSync(imagePath);
      const ext = path.extname(imagePath).toLowerCase();
      const mimeType = ext === '.png' ? 'image/png' :
                       ext === '.svg' ? 'image/svg+xml' :
                       ext === '.pdf' ? 'application/pdf' : 'image/png';
      return `data:${mimeType};base64,${buffer.toString('base64')}`;
    }
    return null;
  });

  // Save image to user-chosen location
  ipcMain.handle('python:save-image', async (_, sourcePath: string, destPath: string) => {
    try {
      // Ensure destination directory exists
      const destDir = path.dirname(destPath);
      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }
      fs.copyFileSync(sourcePath, destPath);
      return { success: true };
    } catch (err) {
      return { success: false, error: String(err) };
    }
  });

  // Clear temp files
  ipcMain.handle('python:clear-temp', async () => {
    try {
      const files = fs.readdirSync(TEMP_DIR);
      files.forEach(f => {
        try { fs.unlinkSync(path.join(TEMP_DIR, f)); } catch {}
      });
      return { success: true };
    } catch (err) {
      return { success: false, error: String(err) };
    }
  });
}
