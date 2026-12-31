$(function() {
	// auto sign in
	const savedName = sessionStorage.name || localStorage.name;
	const savedPwd = sessionStorage.pwd || localStorage.pwd;
	if (savedName) {
		signIn(savedName, savedPwd, false).then(() => checkParams());
	} else {
		setSignInMode('signIn');
		document.getElementById('scrabbleGrid').dataset.signedin = "false";
		checkParams();
	}

	// check share ability
	enableShare();
});

var account = {};

async function signIn(name = document.getElementById('signInUsername').value, pwd = document.getElementById('signInPwd').value, showToast = true) {
	const formEl = document.getElementById('signInForm');
	const usernameField = document.getElementById('signInUsername');
	const pwdField = document.getElementById('signInPwd');
	const submitButton = document.getElementById('signInSubmitButton');

	// show the loading screen
	const scrabbleGrid = document.getElementById('scrabbleGrid');
	scrabbleGrid.dataset.signedin = "loading";

	// make the request
	var req = request('signIn.php', {name, pwd});

	// set a minimum load time
	var timer = new Promise(resolve => {
		setTimeout(resolve, 740);
	});

	// make sure the material-symbols are ready
	var msLoaded = new Promise((resolve, reject) => {
		let num = 0;
		const int = setInterval(() => {
			const ready = document.fonts.check("24px 'Material Symbols Rounded'");
			if (ready) {
				clearInterval(int);
				resolve();
				return;
			}
			num++;
			if (num > 600) {
				clearInterval(int);
				reject();
				return;
			}
		}, 100);
	});

	try {

		// when the request is finished, the document's fonts are loaded, and the timer is up
		const values = await Promise.all([req, document.fonts.ready, msLoaded, timer]);

		// the response from the sign in request specifically
		// (we don't care about the other requests)
		const res = values[0];

		// if there has been an error (incorrect name/pwd),
		if (res.errorLevel > 0) {
			textModal("Error", res.message, {
				complete: function() {
					// set up the form
					setSignInMode('signIn');
					
					usernameField.select();
					pwdField.value = "";
				}
			});

			// clear localStorage and sessionStorage
			localStorage.removeItem('name');
			localStorage.removeItem('pwd');
			sessionStorage.removeItem('name');
			sessionStorage.removeItem('pwd');

			// show the signed out screen
			scrabbleGrid.dataset.signedin = "false";

			return;
		}
		account = res.data;
		account.pwd = pwd;

		if (!account.temporaryAccount) {
			localStorage.name = account.name;
			localStorage.pwd = pwd;
		}
		sessionStorage.name = account.name;
		sessionStorage.pwd = pwd;

		const accountNameLabels = document.getElementsByClassName("account-name-label");
		for (const label of accountNameLabels) {
			label.textContent = account.name;
		}

		formEl.reset();
		setSignInMode('signOut');

		app.updateGamesList();
		
		updateFriendsList(account.friends);
		updateRequestList(account.requests);
		updateSentRequestList(account.sentRequests);

		// initialize settings
		app.initSettings(account.settings);

		// initialize notification methods
		app.setMethods(account.notificationMethods);

		// show the signed in page
		scrabbleGrid.dataset.signedin = "true";

		// show the toast
		if (showToast) toast("Account", "Now signed in as <b>" + account.name + "</b>");

		// go ahead and load the files for checking points for the user's default language
		lazyLoadInfo(app.getSetting("default_language"));

	} catch (err) {

		console.error("Sign-in could not be completed:", err);
		setSignInMode('signIn');
		
		scrabbleGrid.dataset.signedin = "false";

	}
}

function emailAddressCheck() {
	const usernameField = document.getElementById('createAccountUsername');
	const username = usernameField.value;
	const isEmail = /.+\@.+\..+/gi.test(username);
	if (isEmail) {
		document.getElementById('emailAddressWarning').classList.remove('hidden');
	} else {
		document.getElementById('emailAddressWarning').classList.add('hidden');
	}
}

function createAccount(name = $('#createAccountUsername').val(), pwd = $('#createAccountPwd').val(), confirmPwd = $('#createAccountConfirmPwd').val()) {
	if (name.length < 3) {
		alert("Name must be at least three characters long.");
		return;
	}
	if (pwd.length < 8) {
		alert("Password must be at least eight characters long.");
		return;
	}
	if (pwd !== confirmPwd) {
		alert("Passwords must match.");
		return;
	}

	request('createAccount.php', {name, pwd}).then(res => {
		if (res.errorLevel > 0) {
			textModal("Error", res.message);
			return;
		}
		signIn(name, pwd);
	}).catch(err => {
		console.error(err);
	});
}

function signOut(confirm = true) {
	function doIt() {
		// show the loader for a little bit
		document.getElementById('scrabbleGrid').dataset.signedin = "loading";

		// remove name and password from storage
		localStorage.removeItem('name');
		localStorage.removeItem('pwd');
		sessionStorage.removeItem('name');
		sessionStorage.removeItem('pwd');

		// remove the account and any loaded game
		account = {};
		game = {};
		canvas.destruct = true;

		removeHandlers();

		// switch the sign in mode
		setSignInMode('signIn');

		// wait a bit then change the app state
		setTimeout(() => {
			document.getElementById('scrabbleGrid').dataset.signedin = "false";
		}, 740);
	}

	if (confirm) {
		textModal("Sign Out", "Are you sure you want to sign out?", {
			cancelable: true,
			complete: doIt
		});
	} else {
		doIt();
	}
}