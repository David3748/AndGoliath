// Every automated browser pass is silent, including a visitor with sound remembered on.
localStorage.setItem('andgoliath:music', 'off');
HTMLMediaElement.prototype.play = function () { this.muted = true; return Promise.resolve(); };
