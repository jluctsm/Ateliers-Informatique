# Suivi des ateliers informatiques

Application web légère, sans serveur ni compte. Ouvrir `index.html` dans un navigateur récent.

## Utilisation

1. Dans **Participants**, ajouter les noms du groupe.
2. Dans **Séances**, créer une séance avec sa date et son sujet, puis indiquer présent ou absent pour chaque participant.
3. Dans **Statistiques**, choisir le regroupement par semaine, mois ou année, puis sélectionner une période précise ou toutes les périodes.
4. Cliquer sur **Imprimer** pour imprimer le bilan affiché. Utiliser les boutons ⇩ et ⇧ en haut à droite pour exporter ou importer une sauvegarde JSON.

Le bouton 🔐 en haut à droite permet de configurer ou changer le code personnel. Ce code de 4 à 6 chiffres est demandé avant la création d’une nouvelle séance et avant la suppression d’une séance. Il est enregistré sous forme d’empreinte dans le navigateur ; il n’est pas écrit en clair dans l’application.

Les informations sont conservées dans le stockage local du navigateur utilisé. À l’export, choisissez l’emplacement de la sauvegarde dans la fenêtre « Enregistrer sous » (par exemple `Developpements/SuiviAteliers`). Sur les navigateurs qui ne proposent pas cette fenêtre, le fichier est téléchargé selon le réglage de téléchargement du navigateur. Une sauvegarde exportée permet de transférer les données vers un autre navigateur ou ordinateur. L’import remplace les données présentes dans le navigateur.
