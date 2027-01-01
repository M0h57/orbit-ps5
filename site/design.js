// Apply the selected edition before paint, even on slow connections.
try{
  if (JSON.parse(localStorage.getItem('orbit:design'))==='classic') {
    document.documentElement.dataset.design='classic';
  }
}catch{}
