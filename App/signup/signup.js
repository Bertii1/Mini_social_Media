document.addEventListener("DOMContentLoaded", () => {
  const signupButton = document.getElementById("signup-button");
  const password = document.getElementById("password");
  const confirm_password = document.getElementById("confirm_password");

  signupButton.addEventListener("click", async () => {
    // aggiunto async
    let username = document.getElementById("username").value;

    if (arePasswordsEqual(password.value, confirm_password.value)) {
      if((await signUp(username,password.value)).status == 200){
      const res = await GetSignedToken(username);
      console.log(res)
      const json = res // risposta già in JSON
      document.cookie = `token=${json.key}; path=/; SameSite=Strict`; // usare .key
      window.location.href = "../Home/Home.html"
      }else{
        alert("errore nell aggiunta del nuovo utente")
      }
    } else {
      alert("le password non sono uguali");
    }
    
  });

  async function GetSignedToken(username) {
    const response = await fetch("/signToken", {
      method: "GET",
      headers: { username: username },
    });
    return await response.json(); // restituisce { key: "..." }
  }
  //////////////////////////////////////////
  async function signUp(username, password) {
    const response = await fetch("/signUp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username: username,
        password: password
      })
    });
    return response;
  }
});

function arePasswordsEqual(password, confirm_password) {
  return password === confirm_password;
}
