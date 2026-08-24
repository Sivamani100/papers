declare global {
  interface Window {
    electron: {
      invoke: (channel: string, ...args: any[]) => Promise<any>;
      on: (channel: string, callback: (...args: any[]) => void) => void;
      removeAllListeners: (channel: string) => void;
    };
  }
}

// Check if running in Electron environment
const isElectron = typeof window !== 'undefined' && window.electron !== undefined;

export const electronBridge = {
  python: {
    check: () => 
      isElectron 
        ? window.electron.invoke('python:check') 
        : Promise.resolve({ available: true, version: 'Python 3.10.0 (Mock)', command: 'python' }),
    installDeps: (libs: string[]) => 
      isElectron 
        ? window.electron.invoke('python:install-deps', libs) 
        : Promise.resolve({ success: true, output: 'Mock install successful' }),
    execute: (script: string, filename: string) => 
      isElectron 
        ? window.electron.invoke('python:execute', script, filename) 
        : Promise.resolve({ 
            success: true, 
            imageData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 
            outputPath: '/mock/path/image.png',
            stdout: 'Mock execution successful',
            stderr: ''
          }),
    saveImage: (src: string, dest: string) => 
      isElectron 
        ? window.electron.invoke('python:save-image', src, dest) 
        : Promise.resolve({ success: true }),
    clearTemp: () => 
      isElectron 
        ? window.electron.invoke('python:clear-temp') 
        : Promise.resolve({ success: true }),
  },
  store: {
    get: (key: string) => 
      isElectron 
        ? window.electron.invoke('store:get', key) 
        : Promise.resolve(
            typeof window !== 'undefined' ? localStorage.getItem(`rviz_${key}`) ? JSON.parse(localStorage.getItem(`rviz_${key}`)!) : null : null
          ),
    set: (key: string, value: any) => 
      isElectron 
        ? window.electron.invoke('store:set', key, value) 
        : Promise.resolve(
            typeof window !== 'undefined' ? localStorage.setItem(`rviz_${key}`, JSON.stringify(value)) : null
          ),
    delete: (key: string) => 
      isElectron 
        ? window.electron.invoke('store:delete', key) 
        : Promise.resolve(
            typeof window !== 'undefined' ? localStorage.removeItem(`rviz_${key}`) : null
          ),
  },
  dialog: {
    saveFile: (defaultName: string) => 
      isElectron 
        ? window.electron.invoke('dialog:save-file', defaultName) 
        : Promise.resolve('/mock/save/path/' + defaultName),
    openFolder: () => 
      isElectron 
        ? window.electron.invoke('dialog:open-folder') 
        : Promise.resolve('/mock/folder/path'),
  },
  file: {
    write: (filePath: string, data: string, isBinary: boolean = false) =>
      isElectron
        ? window.electron.invoke('file:write', filePath, data, isBinary)
        : Promise.resolve({ success: true }),
  },
  app: {
    getVersion: () => 
      isElectron 
        ? window.electron.invoke('app:version') 
        : Promise.resolve('1.0.0-mock'),
  },
  window: {
    minimize: () => 
      isElectron 
        ? window.electron.invoke('window:minimize') 
        : Promise.resolve(true),
    maximize: () => 
      isElectron 
        ? window.electron.invoke('window:maximize') 
        : Promise.resolve(true),
    close: () => 
      isElectron 
        ? window.electron.invoke('window:close') 
        : Promise.resolve(true),
    isMaximized: () => 
      isElectron 
        ? window.electron.invoke('window:is-maximized') 
        : Promise.resolve(false),
  }
};
