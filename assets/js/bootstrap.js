// 通常のスクリプトで先に起動方法を確認し、モジュールが読めない場合も案内する。
(() => {
  const scriptURL = document.currentScript.src;
  // Share the hand-drawn headings across inner pages; keep the home design.
  if (document.body.dataset.page !== 'index') {
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('../css/natural-heading.css', scriptURL).href;
    document.head.append(stylesheet);
  }
  const main = document.querySelector('#main');
  const loading = main.querySelector('.loading');
  function message(title, description, instructions) {
    const panel = document.createElement('section');
    panel.className = 'card';
    panel.setAttribute('role', 'alert');
    const heading = document.createElement('h2');
    heading.textContent = title;
    const text = document.createElement('p');
    text.textContent = description;
    panel.append(heading, text);
    if (instructions) {
      const steps = document.createElement('ol');
      for (const instruction of instructions) {
        const item = document.createElement('li');
        item.textContent = instruction;
        steps.append(item);
      }
      const alternative = document.createElement('p');
      alternative.className = 'small muted';
      alternative.textContent = 'Node.jsがインストール済みなら、プロジェクトフォルダで npm start を実行し、http://127.0.0.1:4173/ を開く方法も使えます。';
      panel.append(steps, alternative);
    }
    main.querySelector('.loading')?.remove();
    main.querySelector('[data-startup-message]')?.remove();
    panel.dataset.startupMessage = 'true';
    main.append(panel);
  }
  if (location.protocol === 'file:') {
    message('HTTPサーバーで開いてください',
      'HTMLを直接開いたため、ブラウザの制約でアプリを起動できません。ファイルは正常に保存されています。',
      ['VS Codeで food-concierge フォルダを開きます。',
       'Live Server拡張機能を利用し、index.htmlを右クリックして「Open with Live Server」を選びます。',
       'アドレスが http://127.0.0.1:… または http://localhost:… で始まる画面で操作してください。']);
    return;
  }
  const timeout = setTimeout(() => {
    if (main.querySelector('.loading')) message('読み込みに時間がかかっています',
      'HTTPサーバーが動作していることを確認し、ブラウザを再読み込みしてください。');
  }, 20000);
  import(new URL('./pages/main.js', scriptURL).href)
    .then(module => module.ready)
    .catch(() => message('アプリを読み込めませんでした',
      'JavaScriptの配信を確認してください。HTTPサーバーを起動し、プロジェクトのindex.htmlを開いて再読み込みしてください。'))
    .finally(() => clearTimeout(timeout));
})();
