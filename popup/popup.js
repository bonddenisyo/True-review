const googleInput  = document.getElementById('googleKey')
const googleStatus = document.getElementById('googleStatus')
const savedMsg     = document.getElementById('savedMsg')

function setStatus(el, value) {
  if (value) {
    el.textContent = `Set (…${value.slice(-4)})`
    el.className = 'key-status set'
  } else {
    el.textContent = 'Not set'
    el.className = 'key-status unset'
  }
}

chrome.storage.sync.get(['googleApiKey'], ({ googleApiKey }) => {
  if (googleApiKey) googleInput.value = googleApiKey
  setStatus(googleStatus, googleApiKey)
})

document.getElementById('googleToggle').addEventListener('click', () => {
  googleInput.type = googleInput.type === 'password' ? 'text' : 'password'
})

document.getElementById('googleClear').addEventListener('click', () => {
  googleInput.value = ''
  setStatus(googleStatus, '')
})

document.getElementById('save').addEventListener('click', () => {
  const googleKey = googleInput.value.trim()
  chrome.storage.sync.set({ googleApiKey: googleKey }, () => {
    setStatus(googleStatus, googleKey)
    savedMsg.style.display = 'block'
    setTimeout(() => { savedMsg.style.display = 'none' }, 2000)
  })
})
