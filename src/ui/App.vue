<script setup>
import HelloWorld from "./components/HelloWorld.vue";
</script>

<template>
  <div class="container">
    <a
      href="https://www.electronjs.org/"
      target="_blank"
      rel="noopener noreferrer"
    >
      <img src="../../favicon.png" class="logo electron" alt="Electron logo" />
    </a>

    <h1>+</h1>

    <a href="https://vuejs.org/" target="_blank" rel="noopener noreferrer">
      <img src="./assets/vue.svg" class="logo vue" alt="Vue logo" />
    </a>
  </div>

  <HelloWorld msg="Hello Electron + Vue" />
</template>

<style scoped>
.logo {
  height: 6em;
  padding: 1.5em;
  will-change: filter;
  transition: filter 300ms;
}

.logo.electron:hover {
  cursor: pointer;
  filter: drop-shadow(0 0 2em #646cffaa);
}

.logo.vue:hover {
  filter: drop-shadow(0 0 2em #42b883aa);
}

.container {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
}
</style>
