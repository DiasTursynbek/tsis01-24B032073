// Runs before the first paint (not deferred): marks that JavaScript is available, so the mobile
// navigation starts collapsed and the page does not jump when main.js loads (layout shift).
document.documentElement.classList.add('js');
