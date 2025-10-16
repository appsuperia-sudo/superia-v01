#!/usr/bin/env python3
"""
Script d'extraction des codes postaux depuis les noms de clients
Extrait les CP à 5 chiffres et nettoie les noms
"""

import re
import json
import csv
from pathlib import Path

# Charger les clients depuis le CSV
csv_path = Path('/home/superia/appsia/contacts.csv')
clients = []

with open(csv_path, 'r', encoding='utf-8') as f:
    reader = csv.reader(f)
    for row in reader:
        if row and row[0]:  # Si le nom n'est pas vide
            nom = row[0].strip()
            # Le téléphone est généralement dans les colonnes suivantes
            telephone = None
            for cell in row[1:]:
                if cell and cell.startswith('+33'):
                    telephone = cell.strip()
                    break

            if nom and telephone:
                clients.append({
                    'nom': nom,
                    'telephone': telephone
                })

# Pattern pour détecter un code postal français (5 chiffres, pas une année)
# Codes postaux valides: 01000 à 99999 (sauf 00xxx, 96xxx-99xxx DOM-TOM)
CP_PATTERN = r'\b([0-9]{5})\b'

def est_code_postal_valide(cp):
    """Vérifie si un nombre à 5 chiffres est un code postal français valide"""
    try:
        cp_int = int(cp)
        # Codes postaux métropole: 01000-95999
        # On exclut:
        # - 00xxx (invalide)
        # - 96xxx, 97xxx, 98xxx, 99xxx (DOM-TOM, mais on peut les garder)
        # - 20xx (années 2000-2099, confusion avec années)
        # - 19xx, 18xx (années anciennes)

        if cp_int < 1000:  # 00xxx invalide
            return False

        # Exclure les années probables
        if 1800 <= cp_int <= 2099:
            return False

        # Codes postaux français valides
        if 1000 <= cp_int <= 99999:
            return True

        return False
    except ValueError:
        return False

def extraire_code_postal(nom):
    """
    Extrait le code postal d'un nom et retourne (code_postal, nom_nettoye)
    """
    if not nom:
        return None, nom

    # Chercher tous les nombres à 5 chiffres
    matches = re.findall(CP_PATTERN, nom)

    code_postal = None
    for match in matches:
        if est_code_postal_valide(match):
            code_postal = match
            break  # Prendre le premier CP valide trouvé

    if code_postal:
        # Nettoyer le nom en retirant le code postal
        nom_nettoye = nom.replace(code_postal, '').strip()
        # Nettoyer les espaces multiples
        nom_nettoye = re.sub(r'\s+', ' ', nom_nettoye)
        # Nettoyer les caractères isolés
        nom_nettoye = re.sub(r'\s+([,\-/])\s+', r'\1 ', nom_nettoye)
        nom_nettoye = nom_nettoye.strip()

        return code_postal, nom_nettoye

    return None, nom

# Statistiques
clients_avec_cp = []
clients_sans_cp = []

print("🔍 ANALYSE DES CODES POSTAUX DANS LES NOMS\n")
print("=" * 60)

for client in clients:
    nom_original = client.get('nom', '')
    telephone = client.get('telephone', '')

    cp, nom_nettoye = extraire_code_postal(nom_original)

    if cp:
        clients_avec_cp.append({
            'telephone': telephone,
            'nom_original': nom_original,
            'nom_nettoye': nom_nettoye,
            'code_postal': cp
        })
        print(f"✅ CP trouvé: {cp}")
        print(f"   Avant: {nom_original}")
        print(f"   Après: {nom_nettoye}")
        print()

print("=" * 60)
print(f"\n📊 STATISTIQUES:")
print(f"   - Total clients analysés: {len(clients)}")
print(f"   - Clients avec CP dans nom: {len(clients_avec_cp)}")
if len(clients) > 0:
    print(f"   - Pourcentage: {len(clients_avec_cp)/len(clients)*100:.1f}%")
else:
    print(f"   - Pourcentage: N/A (aucun client)")

# Générer le SQL de mise à jour
sql_file = Path('/home/superia/appsia/superia-v01/supabase/update_codes_postaux.sql')
with open(sql_file, 'w', encoding='utf-8') as f:
    f.write("-- 📮 MISE À JOUR DES CODES POSTAUX EXTRAITS DES NOMS\n")
    f.write("-- Généré automatiquement depuis extract_codes_postaux.py\n\n")

    for client in clients_avec_cp:
        tel = client['telephone']
        # Normaliser le téléphone (retirer espaces)
        tel_normalized = tel.replace(' ', '')
        nom_clean = client['nom_nettoye'].replace("'", "''")  # Échapper apostrophes
        cp = client['code_postal']

        f.write(f"-- {client['nom_original']} → {nom_clean} ({cp})\n")
        f.write(f"UPDATE clients SET\n")
        f.write(f"  nom = '{nom_clean}',\n")
        f.write(f"  adresse_code_postal = '{cp}'\n")
        f.write(f"WHERE telephone = '{tel_normalized}' OR telephone = '{tel}';\n\n")

    # Compter les mises à jour
    f.write(f"-- ✅ {len(clients_avec_cp)} clients mis à jour\n")

print(f"\n✅ SQL généré: {sql_file}")
print(f"   → {len(clients_avec_cp)} requêtes UPDATE\n")

# Sauvegarder les détails pour référence
details_file = Path('/home/superia/appsia/superia-v01/scripts/codes_postaux_extraits.json')
with open(details_file, 'w', encoding='utf-8') as f:
    json.dump({
        'total_clients': len(clients),
        'clients_avec_cp': len(clients_avec_cp),
        'details': clients_avec_cp
    }, f, indent=2, ensure_ascii=False)

print(f"✅ Détails sauvegardés: {details_file}\n")
