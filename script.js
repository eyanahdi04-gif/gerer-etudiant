// ============================================
// OBSERVER
// ============================================

class Observer {
  notify() {
    throw new Error("Tu dois implémenter notify() !")
  }
}

// ============================================
// NOTIFIER
// ============================================

class Notifier {
  #observers = []

  addObserver(observer) {
    this.#observers.push(observer)
  }

  notify() {
    this.#observers.forEach((observer) => observer.notify())
  }
}

// ============================================
// MODEL — représente un Eleve
// ============================================

class Eleve {
  #id
  #nom
  #prenom
  #classe
  #matiere
  #note

  constructor(id, nom, prenom, classe, matiere, note) {
    this.#id = id
    this.#nom = nom
    this.#prenom = prenom
    this.#classe = classe
    this.#matiere = matiere
    this.#note = note
  }

  get id()      { return this.#id }
  get nom()     { return this.#nom }
  get prenom()  { return this.#prenom }
  get classe()  { return this.#classe }
  get matiere() { return this.#matiere }
  get note()    { return this.#note }
}

// ============================================
// CONTROLLER — hérite de Notifier
// ============================================

class Controller extends Notifier {
  #eleves = []

  get eleves() { return this.#eleves }

  // Charger tous les eleves depuis l API
  async loadEleves() {
    const response = await fetch("http://localhost:3000/eleves")
    const data = await response.json()
    this.#eleves = data.map((e) =>
      new Eleve(e.id, e.nom, e.prenom, e.classe, e.matiere, e.note)
    )
    this.notify()
  }

  // Ajouter un eleve
  async addEleve(nom, prenom, classe, matiere, note) {
    if (!nom || !prenom || !classe || !matiere || note === "") return

    const response = await fetch("http://localhost:3000/eleves", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nom, prenom, classe, matiere, note: Number(note) })
    })

    const data = await response.json()
    this.#eleves.push(new Eleve(data.id, data.nom, data.prenom, data.classe, data.matiere, data.note))
    this.notify()
  }

  // Supprimer un eleve
  async deleteEleve(id) {
    await fetch(`http://localhost:3000/eleves/${id}`, {
      method: "DELETE"
    })

    this.#eleves = this.#eleves.filter((e) => e.id !== id)
    this.notify()
  }

  // Modifier un eleve
  async updateEleve(id, nom, prenom, classe, matiere, note) {
    const response = await fetch(`http://localhost:3000/eleves/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nom, prenom, classe, matiere, note: Number(note) })
    })

    const data = await response.json()
    this.#eleves = this.#eleves.map((e) =>
      e.id === id
        ? new Eleve(data.id, data.nom, data.prenom, data.classe, data.matiere, data.note)
        : e
    )
    this.notify()
  }
}

// ============================================
// VIEW — implémente Observer
// ============================================

class View extends Observer {
  #controller
  #editingId = null

  constructor(controller) {
    super()
    this.#controller = controller
    this.#controller.addObserver(this)

    // Bouton Ajouter
    document.querySelector("#btn-add").addEventListener("click", () => {
      this.#onClickAdd()
    })

    // Bouton Modifier
    document.querySelector("#btn-update").addEventListener("click", () => {
      this.#onClickUpdate()
    })

    // Bouton Annuler
    document.querySelector("#btn-cancel").addEventListener("click", () => {
      this.#resetForm()
    })
  }

  // Appelee par le Controller a chaque changement
  notify() {
    this.#render()
  }

  // Lire les valeurs du formulaire
  #getFormValues() {
    return {
      nom:     document.querySelector("#txt-nom").value.trim(),
      prenom:  document.querySelector("#txt-prenom").value.trim(),
      classe:  document.querySelector("#txt-classe").value.trim(),
      matiere: document.querySelector("#txt-matiere").value.trim(),
      note:    document.querySelector("#txt-note").value
    }
  }

  // Remplir le formulaire pour modification
  #fillForm(eleve) {
    document.querySelector("#txt-nom").value     = eleve.nom
    document.querySelector("#txt-prenom").value  = eleve.prenom
    document.querySelector("#txt-classe").value  = eleve.classe
    document.querySelector("#txt-matiere").value = eleve.matiere
    document.querySelector("#txt-note").value    = eleve.note

    // Afficher boutons Modifier et Annuler, cacher Ajouter
    document.querySelector("#btn-add").classList.add("hidden")
    document.querySelector("#btn-update").classList.remove("hidden")
    document.querySelector("#btn-cancel").classList.remove("hidden")
  }

  // Remettre le formulaire a zero
  #resetForm() {
    document.querySelector("#txt-nom").value     = ""
    document.querySelector("#txt-prenom").value  = ""
    document.querySelector("#txt-classe").value  = ""
    document.querySelector("#txt-matiere").value = ""
    document.querySelector("#txt-note").value    = ""

    this.#editingId = null

    // Afficher bouton Ajouter, cacher Modifier et Annuler
    document.querySelector("#btn-add").classList.remove("hidden")
    document.querySelector("#btn-update").classList.add("hidden")
    document.querySelector("#btn-cancel").classList.add("hidden")
  }

  // Action bouton Ajouter
  #onClickAdd() {
    const { nom, prenom, classe, matiere, note } = this.#getFormValues()
    this.#controller.addEleve(nom, prenom, classe, matiere, note)
    this.#resetForm()
  }

  // Action bouton Modifier
  #onClickUpdate() {
    if (!this.#editingId) return
    const { nom, prenom, classe, matiere, note } = this.#getFormValues()
    this.#controller.updateEleve(this.#editingId, nom, prenom, classe, matiere, note)
    this.#resetForm()
  }

  // Couleur de la note
  #getNoteClass(note) {
    if (note >= 14) return "note-good"
    if (note >= 10) return "note-medium"
    return "note-bad"
  }

  // Rendu du tableau dans le DOM
  #render() {
    const tbody  = document.querySelector("#eleves-list")
    const counter = document.querySelector("#counter")
    const moyenne = document.querySelector("#moyenne")
    const eleves  = this.#controller.eleves

    // Vider le tableau
    tbody.innerHTML = ""

    // Creer une ligne par eleve
    eleves.forEach((eleve) => {
      const tr = document.createElement("tr")

      tr.innerHTML = `
        <td>${eleve.nom}</td>
        <td>${eleve.prenom}</td>
        <td>${eleve.classe}</td>
        <td>${eleve.matiere}</td>
        <td>
          <span class="note-badge ${this.#getNoteClass(eleve.note)}">
            ${eleve.note}/20
          </span>
        </td>
        <td>
          <button class="btn-edit">Modifier</button>
          <button class="btn-delete">Supprimer</button>
        </td>
      `

      // Bouton Modifier
      tr.querySelector(".btn-edit").addEventListener("click", () => {
        this.#editingId = eleve.id
        this.#fillForm(eleve)
      })

      // Bouton Supprimer
      tr.querySelector(".btn-delete").addEventListener("click", () => {
        this.#controller.deleteEleve(eleve.id)
      })

      tbody.appendChild(tr)
    })

    // Mettre a jour le compteur
    counter.textContent = `${eleves.length} élève(s)`

    // Calculer la moyenne generale
    if (eleves.length > 0) {
      const total = eleves.reduce((sum, e) => sum + e.note, 0)
      const moy = (total / eleves.length).toFixed(2)
      moyenne.textContent = `Moyenne générale : ${moy}/20`
    } else {
      moyenne.textContent = "Moyenne : --"
    }
  }
}

// ============================================
// APP — point d entree
// ============================================

window.addEventListener("load", async () => {
  const controller = new Controller()
  const view = new View(controller)

  // Charger les eleves existants au demarrage
  await controller.loadEleves()
})