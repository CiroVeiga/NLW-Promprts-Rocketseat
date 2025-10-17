// Chave para identificar os dados salvos pela nossa aplicação no navegador.
const STORAGE_KEY = "prompts_storage"

// Estado carregar os prompts salvos e exibir.
const state = {
  prompts: [],
  selectedId: null,
}

// Seletores dos elementos HTML por ID
const elements = {
  promptTitle: document.getElementById("prompt-title"),
  promptContent: document.getElementById("prompt-content"),
  titleWrapper: document.getElementById("title-wrapper"),
  contentWrapper: document.getElementById("content-wrapper"),
  btnOpen: document.getElementById("btn-open"),
  btnCollapse: document.getElementById("btn-collapse"),
  sidebar: document.querySelector(".sidebar"),
  btnSave: document.getElementById("btn-save"),
  list: document.getElementById("prompt-list"),
  search: document.getElementById("search-input"),
  btnNew: document.getElementById("btn-new"),
  btnCopy: document.getElementById("btn-copy"),
}

// Atualiza o estado do wrapper conforme o conteúdo do elemento
function updateEditableWrapperState(element, wrapper) {
  const hasText = element.textContent.trim().length > 0
  wrapper.classList.toggle("is-empty", !hasText)
}

// Funções para abrir e fechar a sidebar
function openSidebar() {
  elements.sidebar.classList.add("open")
  elements.sidebar.classList.remove("collapsed")
}

function closeSidebar() {
  elements.sidebar.classList.remove("open")
  elements.sidebar.classList.add("collapsed")
}

// Atualiza o estado de todos os elementos editáveis
function updateAllEditableStates() {
  updateEditableWrapperState(elements.promptTitle, elements.titleWrapper)
  updateEditableWrapperState(elements.promptContent, elements.contentWrapper)
}

// Adiciona ouvintes de input para atualizar wrappers em tempo real
function attachAllEditableHandlers() {
  elements.promptTitle.addEventListener("input", function () {
    updateEditableWrapperState(elements.promptTitle, elements.titleWrapper)
  })

  elements.promptContent.addEventListener("input", function () {
    updateEditableWrapperState(elements.promptContent, elements.contentWrapper)
  })
}

function save() {
  const title = elements.promptTitle.textContent.trim()
  // Preserve basic formatting but sanitize input before saving
  const content = sanitizeHtml(elements.promptContent.innerHTML.trim())
  const hasContent = elements.promptContent.textContent.trim()

  if (!title || !hasContent) {
  showToast("Título e conteúdo não podem estar vazios.")
    return
  }

  if (state.selectedId) {
    // Editando um prompt existente
    const existingPrompt = state.prompts.find((p) => p.id === state.selectedId)

    if (existingPrompt) {
      existingPrompt.title = title || "Sem título"
      existingPrompt.content = content || "Sem conteúdo"
    }
  } else {
    // Criando um novo prompt
    const newPrompt = {
      id: Date.now().toString(36),
      title,
      content,
    }

    state.prompts.unshift(newPrompt)
    state.selectedId = newPrompt.id
  }

  renderList(elements.search.value)
  persist()
  showToast("Prompt salvo com sucesso!")
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.prompts))
  } catch (error) {
    console.error("Erro ao salvar no localStorage:", error)
  }
}

function load() {
  try {
    const storage = localStorage.getItem(STORAGE_KEY)
    state.prompts = storage ? JSON.parse(storage) : []
    state.selectedId = null
  } catch (error) {
    console.error("Erro ao carregar do localStorage:", error)
  }
}

function createPromptItem(prompt) {
  // Create DOM nodes safely instead of using innerHTML
  const li = document.createElement('li')
  li.className = 'prompt-item'
  li.setAttribute('data-id', prompt.id)
  li.setAttribute('data-action', 'select')

  const contentDiv = document.createElement('div')
  contentDiv.className = 'prompt-item-content'

  const titleSpan = document.createElement('span')
  titleSpan.className = 'prompt-item-title'
  titleSpan.textContent = prompt.title

  const descSpan = document.createElement('span')
  descSpan.className = 'prompt-item-description'
  // Use temporary element to extract text content from sanitized HTML
  const tmp = document.createElement('div')
  tmp.innerHTML = prompt.content
  descSpan.textContent = tmp.textContent

  contentDiv.appendChild(titleSpan)
  contentDiv.appendChild(descSpan)

  const btn = document.createElement('button')
  btn.className = 'btn-icon'
  btn.title = 'Remover'
  btn.setAttribute('data-action', 'remove')

  const img = document.createElement('img')
  img.src = 'assets/remove.svg'
  img.alt = 'Remover'
  img.className = 'icon icon-trash'

  btn.appendChild(img)

  li.appendChild(contentDiv)
  li.appendChild(btn)

  return li
}

function renderList(filterText = "") {
  // Clear list
  elements.list.innerHTML = ''

  const filtered = state.prompts.filter((prompt) =>
    prompt.title.toLowerCase().includes(filterText.toLowerCase().trim())
  )

  filtered.forEach((p) => {
    const node = createPromptItem(p)
    elements.list.appendChild(node)
  })
}

function newPrompt() {
  state.selectedId = null
  elements.promptTitle.textContent = ""
  elements.promptContent.textContent = ""
  updateAllEditableStates()
  elements.promptTitle.focus()
}

function copySelected() {
  try {
    const content = elements.promptContent

    if (!navigator.clipboard) {
      console.error("Clipboard API não suportada neste ambiente.")
      return
    }

    navigator.clipboard.writeText(content.innerText)

    showToast("Conteúdo copiado para a área de transferência!")
  } catch (error) {
    console.error("Erro ao copiar para a área de transferência:", error)
  }
}

// Eventos
elements.btnSave.addEventListener("click", save)
elements.btnNew.addEventListener("click", newPrompt)
elements.btnCopy.addEventListener("click", copySelected)

elements.search.addEventListener("input", function (event) {
  renderList(event.target.value)
})

elements.list.addEventListener("click", function (event) {
  const removeBtn = event.target.closest("[data-action='remove']")
  const item = event.target.closest("[data-id]")

  if (!item) return

  const id = item.getAttribute("data-id")
  state.selectedId = id

  if (removeBtn) {
    // Remover prompt.
    state.prompts = state.prompts.filter((p) => p.id !== id)
    renderList(elements.search.value)
    persist()
    return
  }

  if (event.target.closest("[data-action='select']")) {
    const prompt = state.prompts.find((p) => p.id === id)

    if (prompt) {
    elements.promptTitle.textContent = prompt.title
    // Insert sanitized HTML into editor (content was sanitized on save)
    elements.promptContent.innerHTML = prompt.content
      updateAllEditableStates()
    }
  }
})

  /* -------------------- Utilities -------------------- */

  // Simple sanitizer: allow a small whitelist of tags and strip others
  function sanitizeHtml(dirty) {
    if (!dirty) return ''
    // Allowed tags
    const ALLOWED = ['b','i','em','strong','p','br','ul','ol','li','code','pre']

    const doc = new DOMParser().parseFromString(dirty, 'text/html')
    const walk = (node) => {
      const children = Array.from(node.childNodes)
      children.forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          if (!ALLOWED.includes(child.tagName.toLowerCase())) {
            // Replace disallowed element with its text content
            const text = document.createTextNode(child.textContent)
            node.replaceChild(text, child)
          } else {
            // Clean attributes
            Array.from(child.attributes).forEach((attr) => child.removeAttribute(attr.name))
            walk(child)
          }
        }
      })
    }

    walk(doc.body)
    return doc.body.innerHTML
  }

  // Simple toast notification (non-blocking)
  function showToast(message, timeout = 3000) {
    let toast = document.getElementById('app-toast')
    if (!toast) {
      toast = document.createElement('div')
      toast.id = 'app-toast'
      toast.style.position = 'fixed'
      toast.style.bottom = '24px'
      toast.style.right = '24px'
      toast.style.background = 'rgba(0,0,0,0.7)'
      toast.style.color = 'white'
      toast.style.padding = '12px 16px'
      toast.style.borderRadius = '8px'
      toast.style.zIndex = 9999
      document.body.appendChild(toast)
    }

    toast.textContent = message
    toast.style.opacity = '1'

    clearTimeout(toast._timeout)
    toast._timeout = setTimeout(() => {
      toast.style.opacity = '0'
    }, timeout)
  }

// Inicialização
function init() {
  load()
  renderList("")
  attachAllEditableHandlers()
  updateAllEditableStates()

  // Estado inicial: sidebar aberta (desktop) ou fechada (mobile)
  elements.sidebar.classList.remove("open")
  elements.sidebar.classList.remove("collapsed")

  // Eventos para abrir/fechar sidebar
  elements.btnOpen.addEventListener("click", openSidebar)
  elements.btnCollapse.addEventListener("click", closeSidebar)
}

// Executa a inicialização ao carregar o script
init()
