#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
🚀 SUPERIA COM2000 - Import 2163 clients réels depuis analyse SMS
Extrait les clients du rapport JSON et génère SQL INSERT pour Supabase
"""

import json
import re
from datetime import datetime

def nettoyer_telephone(tel):
    """Normalise numéro téléphone français"""
    if not tel:
        return None

    # Garder seulement chiffres
    tel_clean = re.sub(r'[^\d]', '', tel)

    # Si commence par 33, remplacer par 0
    if tel_clean.startswith('33') and len(tel_clean) == 11:
        tel_clean = '0' + tel_clean[2:]

    # Valider format français (10 chiffres commençant par 0)
    if len(tel_clean) == 10 and tel_clean.startswith('0'):
        return tel_clean

    return None

def determiner_statut(nb_messages, vehicules, com_refs, montants):
    """Détermine statut client selon activité"""
    # VIP : plus de 20 messages OU plusieurs véhicules OU plusieurs COM
    if nb_messages >= 20 or len(vehicules) > 1 or len(com_refs) > 2:
        return 'vip'
    # Intéressant : 5-20 messages OU au moins 1 véhicule/COM
    elif nb_messages >= 5 or vehicules or com_refs:
        return 'interessant'
    # Commun : le reste
    else:
        return 'commun'

def estimer_ca(nb_messages, com_refs, montants):
    """Estime CA basé sur activité"""
    if montants:
        return sum(montants)

    # Sinon estimer : 1 COM ≈ 200€
    nb_com = len(com_refs) if com_refs else max(1, nb_messages // 3)
    return nb_com * 200

def extraire_clients_json(fichier_json):
    """Extrait clients du rapport JSON"""
    print(f"📂 Lecture {fichier_json}...")

    with open(fichier_json, 'r', encoding='utf-8') as f:
        data = json.load(f)

    clients_data = data.get('clients_codes_raccourci', {})
    stats = data.get('statistiques_globales', {})
    top_clients = dict(stats.get('top_20_clients', []))

    print(f"✅ {len(clients_data)} clients trouvés")

    clients_sql = []

    for telephone, info in clients_data.items():
        # Nettoyer téléphone
        tel_clean = nettoyer_telephone(telephone)
        if not tel_clean:
            continue

        # Extraire données
        annotations = info.get('annotations', [])
        com_refs = info.get('com_references', [])
        vehicules = info.get('vehicules', [])
        pannes = info.get('pannes', [])
        modes_envoi = info.get('modes_envoi', [])
        montants = info.get('montants', [])

        # Nombre messages (depuis top_clients ou défaut)
        nb_messages = top_clients.get(telephone, 1)

        # Déterminer statut
        statut = determiner_statut(nb_messages, vehicules, com_refs, montants)

        # Estimer CA
        ca_total = estimer_ca(nb_messages, com_refs, montants)

        # Nombre interventions estimé
        nb_interventions = len(com_refs) if com_refs else max(1, nb_messages // 4)

        # Véhicule principal
        vehicule_marque = None
        vehicule_modele = None
        if vehicules:
            premier_vehicule = vehicules[0]
            if 'berlingo' in premier_vehicule.lower():
                vehicule_marque = 'Citroën'
                vehicule_modele = 'Berlingo'
            elif 'partner' in premier_vehicule.lower():
                vehicule_marque = 'Peugeot'
                vehicule_modele = 'Partner'
            elif 'c3' in premier_vehicule.lower():
                vehicule_marque = 'Citroën'
                vehicule_modele = 'C3'
            elif 'c4' in premier_vehicule.lower():
                vehicule_marque = 'Citroën'
                vehicule_modele = 'C4'
            elif 'c5' in premier_vehicule.lower():
                vehicule_marque = 'Citroën'
                vehicule_modele = 'C5'
            elif '206' in premier_vehicule or '207' in premier_vehicule or '307' in premier_vehicule or '308' in premier_vehicule:
                vehicule_marque = 'Peugeot'
                vehicule_modele = premier_vehicule
            else:
                vehicule_marque = 'Autre'
                vehicule_modele = premier_vehicule[:50] if len(premier_vehicule) > 50 else premier_vehicule

        # Notes (première annotation tronquée)
        notes = None
        if annotations:
            premiere_annot = annotations[0]
            if len(premiere_annot) > 200:
                notes = premiere_annot[:197] + '...'
            else:
                notes = premiere_annot
            # Échapper apostrophes pour SQL
            notes = notes.replace("'", "''")

        # Nom par défaut basé sur référence COM ou téléphone
        nom = None
        prenom = None
        if com_refs:
            # Utiliser première référence COM comme identifiant (sans "Client")
            nom = f"COM {com_refs[0]}"
        else:
            # Sinon utiliser le téléphone complet comme nom
            nom = tel_clean

        client = {
            'nom': nom,
            'prenom': prenom,
            'telephone': tel_clean,
            'statut': statut,
            'vehicule_marque': vehicule_marque,
            'vehicule_modele': vehicule_modele,
            'ca_total': round(ca_total, 2),
            'nombre_interventions': nb_interventions,
            'references_com': com_refs[:10],  # Max 10
            'pannes_frequentes': pannes[:10],
            'modes_envoi_preferes': modes_envoi[:5],
            'notes': notes
        }

        clients_sql.append(client)

    return clients_sql

def generer_sql_insert(clients):
    """Génère SQL INSERT pour Supabase"""
    print(f"\n📝 Génération SQL pour {len(clients)} clients...")

    sql_parts = []
    sql_parts.append("-- 🚀 SUPERIA COM2000 - Import clients réels depuis 8836 SMS")
    sql_parts.append(f"-- {len(clients)} clients uniques avec données métier décodées")
    sql_parts.append(f"-- Généré le {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    sql_parts.append("")
    sql_parts.append("-- Insertion par batch de 500 pour éviter timeout")
    sql_parts.append("")

    # Insérer par lots de 500
    batch_size = 500
    for i in range(0, len(clients), batch_size):
        batch = clients[i:i+batch_size]
        batch_num = (i // batch_size) + 1
        total_batches = (len(clients) + batch_size - 1) // batch_size

        sql_parts.append(f"-- Batch {batch_num}/{total_batches}")
        sql_parts.append("INSERT INTO clients (")
        sql_parts.append("    nom, prenom, telephone, statut, vehicule_marque, vehicule_modele,")
        sql_parts.append("    ca_total, nombre_interventions, references_com,")
        sql_parts.append("    pannes_frequentes, modes_envoi_preferes, notes")
        sql_parts.append(") VALUES")

        values = []
        for client in batch:
            refs_sql = "{" + ",".join(f'"{r}"' for r in client['references_com']) + "}" if client['references_com'] else '{}'
            pannes_sql = "{" + ",".join(f'"{p}"' for p in client['pannes_frequentes']) + "}" if client['pannes_frequentes'] else '{}'
            envois_sql = "{" + ",".join(f'"{e}"' for e in client['modes_envoi_preferes']) + "}" if client['modes_envoi_preferes'] else '{}'

            nom = f"'{client['nom']}'" if client['nom'] else 'NULL'
            prenom = f"'{client['prenom']}'" if client['prenom'] else 'NULL'
            vehicule_marque = f"'{client['vehicule_marque']}'" if client['vehicule_marque'] else 'NULL'
            vehicule_modele = f"'{client['vehicule_modele']}'" if client['vehicule_modele'] else 'NULL'
            notes = f"'{client['notes']}'" if client['notes'] else 'NULL'

            value = f"({nom}, {prenom}, '{client['telephone']}', '{client['statut']}', {vehicule_marque}, {vehicule_modele}, {client['ca_total']}, {client['nombre_interventions']}, '{refs_sql}'::TEXT[], '{pannes_sql}'::TEXT[], '{envois_sql}'::TEXT[], {notes})"
            values.append(value)

        sql_parts.append(",\n".join(values))
        sql_parts.append("ON CONFLICT (telephone) DO NOTHING;")
        sql_parts.append("")

    sql_parts.append("-- Vérification")
    sql_parts.append("SELECT COUNT(*) as nb_clients, statut")
    sql_parts.append("FROM clients")
    sql_parts.append("GROUP BY statut")
    sql_parts.append("ORDER BY nb_clients DESC;")
    sql_parts.append("")
    sql_parts.append("-- ✅ Import terminé!")

    return "\n".join(sql_parts)

def main():
    print("🚀 IMPORT CLIENTS SUPERIA - Depuis analyse 8836 SMS")
    print("=" * 60)

    # Chemins
    json_file = '/home/superia/appsia/rapport-croisement-complet.json'
    sql_output = '/home/superia/appsia/superia-v01/supabase/import_clients_reels.sql'

    # Extraire clients
    clients = extraire_clients_json(json_file)

    # Stats
    print(f"\n📊 STATISTIQUES:")
    print(f"   Total clients: {len(clients)}")
    print(f"   VIP: {len([c for c in clients if c['statut'] == 'vip'])}")
    print(f"   Intéressant: {len([c for c in clients if c['statut'] == 'interessant'])}")
    print(f"   Commun: {len([c for c in clients if c['statut'] == 'commun'])}")
    print(f"   CA total estimé: {sum(c['ca_total'] for c in clients):,.0f}€")
    print(f"   Avec véhicule: {len([c for c in clients if c['vehicule_marque']])}")
    print(f"   Avec COM refs: {len([c for c in clients if c['references_com']])}")

    # Générer SQL
    sql_content = generer_sql_insert(clients)

    # Sauvegarder
    with open(sql_output, 'w', encoding='utf-8') as f:
        f.write(sql_content)

    print(f"\n✅ Fichier SQL généré: {sql_output}")
    print(f"📦 Taille: {len(sql_content):,} caractères")
    print(f"\n🎯 PROCHAINE ÉTAPE:")
    print(f"   1. Copie le contenu: cat {sql_output}")
    print(f"   2. Va dans Supabase SQL Editor")
    print(f"   3. Colle et Run (peut prendre 10-30 secondes)")
    print(f"   4. Rafraîchis ton app → {len(clients)} clients ! 🎉")

if __name__ == '__main__':
    main()
