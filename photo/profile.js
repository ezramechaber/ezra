// The static homepage owns the résumé and contacts. The camera can still
// run with the ordinary links back to the profile if it is unavailable.
async function loadProfile() {
  const response = await fetch('../')
  if (!response.ok) return

  const template = document.createElement('template')
  template.innerHTML = await response.text()
  const home = template.content
  const contacts = document.createElement('nav')
  contacts.setAttribute('aria-label', 'Contact')
  for (const row of home.querySelectorAll('address .row')) {
    const link = row.querySelector('a')
    link.textContent = row.querySelector('.date').textContent
    contacts.append(link)
  }

  const details = document.createDocumentFragment()
  details.append(home.querySelector('#about-heading + p'), contacts)
  for (const id of ['work-heading', 'education-heading']) {
    const heading = home.getElementById(id)
    const title = document.createElement('h3')
    title.textContent = heading.textContent
    details.append(title, heading.nextElementSibling)
  }

  const links = Array.from(contacts.children, link => link.cloneNode(true))
  document.querySelector('.mast .links a').replaceWith(...links)
  document.getElementById('profile').replaceChildren(details)
}

loadProfile().catch(() => {
  // Keep the links back to the full profile.
})
