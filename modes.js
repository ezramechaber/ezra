// The profile can use the native disclosure even without JavaScript.
for (const picker of document.querySelectorAll('.modes')) {
  const summary = picker.querySelector('summary')
  picker.addEventListener('keydown', event => {
    if (event.key === 'Escape' && picker.open) {
      picker.open = false
      summary.focus()
    }
  })
  picker.addEventListener('focusout', event => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) picker.open = false
  })
  document.addEventListener('click', event => {
    if (!picker.contains(event.target) || event.target.closest('a')) picker.open = false
  })
}
