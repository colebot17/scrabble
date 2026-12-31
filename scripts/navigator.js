function checkParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.has('game')) {
        const gameId = parseInt(params.get('game'));

        // make sure the game id is a number
        if (isNaN(gameId)) {
            textModal("Invalid game id", "The url-specified game is not a valid game id. Check your link and try again.");
            return;
        }

        openGame(gameId);
    }

    if (params.has('tab')) {
        const tab = params.get('tab');
        if (tab === 'friends') {
            showTab('friends');
        }
    }
}

function openGame(gameId) {
    // logical flow to find the game
        
    const gameFindError = () => textModal("Game not found", "You are trying to load a game that you don't have access to. Sign in to the correct account to access game <b>#" + gameId + "</b>.");

    // does the game exist in the current account?
    const inCurrentAccount = account?.games?.find(a => a.id === gameId);
    if (inCurrentAccount) {
        // yes: load game
        loadGame(gameId, 'scrabbleLoader');
    } else {
        gameFindError();
    }
}

function updateGameHistoryState(gameId) {
    history.pushState({game: gameId}, "Game " + gameId, "?game=" + gameId);
}

window.addEventListener('popstate', e => {
    if (e.state && e.state.game) {
        loadGame(e.state.game, 'loader', false);
    } else {
        showTab('home', false);
    }
});