import { createApp } from "vue";
import "./style.css";
import App from "./App.vue";
import { installDevConsoleForwarder } from "./logger.js";

if (import.meta.env.DEV && window.ElectronAPI?.sendLog) {
  installDevConsoleForwarder(console, window.ElectronAPI.sendLog);
}

createApp(App).mount("#app");
