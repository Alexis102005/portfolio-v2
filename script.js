const USERNAME = "Alexis102005";

async function getRepos() {
  const response = await fetch(`https://api.github.com/users/${USERNAME}/repos`);
  const repos = await response.json();
  const totals = {};
  let somme = 0;
  let pourcentage = 0
  for (const repo of repos) {
    const res = await fetch(repo.languages_url);
    const languages = await res.json();
    console.log(repo.name, languages);

    for (const language in languages){
      totals[language]=(totals[language] || 0) + languages[language];
    }
  }
  console.log(totals);
  for (const language in totals){
    somme = somme + totals[language];
  }
  console.log("total d'octects de code:",somme);
  const liste = document.querySelector("#stats");
  for (const language in totals){
   pourcentage = (totals[language]/somme)*100
   console.log("le pourcentage de",language,"est de",pourcentage.toFixed(1),"%");
    const ligne = document.createElement("li");
    ligne.textContent = language +":"+ pourcentage.toFixed(1)+"%" ;
    liste.append(ligne);
  }
}
getRepos();