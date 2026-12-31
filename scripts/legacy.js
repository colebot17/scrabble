// this file exists for the purpose of migrating from global variables to modules.
// this file simply takes various globals and puts them in a place accessible to
// modules, so each module doesn't have to interact with the global scope.

export const legacy = {
    signIn: (n, p, st) => globalThis.signIn(n, p, st),
    signOut: (confirm) => globalThis.signOut(confirm),
    account: () => globalThis.account,
    updateGameInfo: () => globalThis.updateGameInfo()
}