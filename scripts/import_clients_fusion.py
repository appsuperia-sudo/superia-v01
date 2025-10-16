#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
🚀 SUPERIA COM2000 - Import clients FUSION CSV + JSON
Fusionne contacts.csv (références COM) avec rapport JSON (données métier)
"""

import json
import csv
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

def extraire_com_from_name(name):
    """Extrait numéro COM depuis nom (ex: 'Com 0420' -> '0420')"""
    if not name:
        return None

    # Recherche pattern "com XXXX" ou "COM XXXX" (case insensitive)
    match = re.search(r'\bcom\s+(\d+)', name, re.IGNORECASE)
    if match:
        com_num = match.group(1)
        # Exclure plage 2000-2099 (confusion avec années et nom système COM2000)
        if 2000 <= int(com_num) <= 2099:
            return None
        return com_num

    return None

def parser_contacts_csv(fichier_csv):
    """Parse contacts.csv et extrait téléphone + nom + COM"""
    print(f"📂 Lecture {fichier_csv}...")

    contacts_csv = {}

    with open(fichier_csv, 'r', encoding='utf-8') as f:
        reader = csv.DictReader(f)

        for row in reader:
            # Téléphone (Phone 1 - Value)
            tel_raw = row.get('Phone 1 - Value', '').strip()
            tel_clean = nettoyer_telephone(tel_raw)

            if not tel_clean:
                continue

            # Nom (First Name + Last Name)
            first_name = row.get('First Name', '').strip()
            last_name = row.get('Last Name', '').strip()

            # Extraire COM du nom si présent
            com_ref = extraire_com_from_name(first_name)

            # Nom final
            if com_ref:
                nom = f"COM {com_ref}"
            elif first_name:
                nom = f"{first_name} {last_name}".strip()
            else:
                nom = None

            contacts_csv[tel_clean] = {
                'nom': nom,
                'com_ref': com_ref,
                'first_name': first_name,
                'last_name': last_name
            }

    print(f"✅ {len(contacts_csv)} contacts CSV parsés")
    return contacts_csv

def determiner_statut(nb_messages, vehicules, com_refs, montants):
    """Détermine statut client selon activité"""
    if nb_messages >= 20 or len(vehicules) > 1 or len(com_refs) > 2:
        return 'vip'
    elif nb_messages >= 5 or vehicules or com_refs:
        return 'intéressant'  # AVEC accent (français correct)
    else:
        return 'commun'

def valider_reparation(annotations):
    """Vérifie si les messages contiennent une confirmation de réparation EFFECTUÉE"""
    if not annotations:
        return False

    # Concaténer tous les messages en minuscules
    texte_complet = ' '.join(annotations).lower()

    # Mots-clés VALIDANT réparation effectuée (passé, preuve concrète)
    validations_fortes = [
        # Réparation terminée (PASSÉ)
        'réparé', 'a été réparé', 'réparation terminée', 'réparation réussie',
        'réparation effectuée', 'commodo est réparé', 'fonctionne',
        # Colis RETOURNÉ au client (preuve d'expédition)
        'expédié', 'colis expédié', 'votre colis',
        'numéro de suivi', 'suivre votre colis', 'suivi :', 'numéro :',
        'colissimo', 'chronopost', 'gls', 'livraison',
        # Paiement REÇU
        'virement reçu', 'paiement reçu', 'règlement reçu',
        'avez payé', 'bien reçu le paiement',
        # Rendez-vous PASSÉ
        'merci de votre visite', 'plaisir de vous rencontrer',
        'merci d\'être venu', 'suite à votre passage'
    ]

    # Mots-clés à EXCLURE (devis, instructions, futur)
    exclusions = [
        'pour la réparation', 'pour l\'envoi', 'voici nos coordonnées',
        'veuillez envoyer', 'envoyez votre', 'notre adresse',
        'tarif', 'devis', 'prix'
    ]

    # Vérifier qu'il n'y a PAS d'exclusion
    if any(excl in texte_complet for excl in exclusions):
        # Si on trouve une exclusion, il faut une validation TRÈS forte
        validations_tres_fortes = [
            'réparé', 'expédié', 'numéro de suivi', 'virement reçu',
            'votre colis', 'suivre votre colis'
        ]
        return any(mot in texte_complet for mot in validations_tres_fortes)

    # Sinon chercher une validation forte
    return any(mot in texte_complet for mot in validations_fortes)

def estimer_ca(nb_messages, com_refs, montants, annotations):
    """Estime CA basé sur activité (max 400€ par intervention)"""
    # Filtrer les vrais montants (se terminent par 0 ou 5)
    vrais_montants = [m for m in montants if m % 10 == 0 or m % 10 == 5]

    # Valider que la réparation a bien eu lieu
    reparation_validee = valider_reparation(annotations)

    if vrais_montants and reparation_validee:
        ca = sum(vrais_montants)
        return min(ca, 400)  # Plafonner à 400€ max

    # Sinon estimation basée sur nombre de COM/messages
    nb_com = len(com_refs) if com_refs else max(1, nb_messages // 3)

    # Tarifs dégressifs selon activité
    if nb_com >= 3:
        ca = 400  # Client régulier : tarif max
    elif nb_com == 2:
        ca = 300  # 2 interventions
    else:
        ca = 200  # 1 intervention

    return ca

def fusionner_donnees(contacts_csv, fichier_json):
    """Fusionne contacts CSV avec données JSON"""
    print(f"\n📂 Lecture {fichier_json}...")

    with open(fichier_json, 'r', encoding='utf-8') as f:
        data = json.load(f)

    clients_data = data.get('clients_codes_raccourci', {})
    stats = data.get('statistiques_globales', {})
    top_clients = dict(stats.get('top_20_clients', []))

    print(f"✅ {len(clients_data)} clients JSON trouvés")

    clients_fusion = []
    telephones_traites = set()

    # Parcourir tous les téléphones du JSON
    for telephone, info in clients_data.items():
        tel_clean = nettoyer_telephone(telephone)
        if not tel_clean or tel_clean in telephones_traites:
            continue

        telephones_traites.add(tel_clean)

        # Données du JSON
        annotations = info.get('annotations', [])
        com_refs_json_raw = info.get('com_references', [])

        # Filtrer les COM 2000-2099 (confusion avec années/nom système)
        com_refs_json = []
        for ref in com_refs_json_raw:
            try:
                if not (2000 <= int(ref) <= 2099):
                    com_refs_json.append(ref)
            except (ValueError, TypeError):
                com_refs_json.append(ref)

        vehicules = info.get('vehicules', [])
        pannes = info.get('pannes', [])
        modes_envoi = info.get('modes_envoi', [])
        montants = info.get('montants', [])
        nb_messages = top_clients.get(telephone, 1)

        # Fusion avec CSV si trouvé
        csv_data = contacts_csv.get(tel_clean, {})

        # Nom : Priorité au CSV (supprimer apostrophes)
        if csv_data.get('nom'):
            nom = csv_data['nom'].replace("'", " ")
        elif com_refs_json:
            nom = f"COM {com_refs_json[0]}"
        else:
            nom = tel_clean

        # Références COM : Merger CSV + JSON
        com_refs_merged = []
        if csv_data.get('com_ref'):
            com_refs_merged.append(csv_data['com_ref'])
        com_refs_merged.extend(com_refs_json)
        # Dédoublonner
        com_refs_merged = list(dict.fromkeys(com_refs_merged))[:10]

        # Statut et CA
        statut = determiner_statut(nb_messages, vehicules, com_refs_merged, montants)
        ca_total = estimer_ca(nb_messages, com_refs_merged, montants, annotations)
        nb_interventions = len(com_refs_merged) if com_refs_merged else max(1, nb_messages // 4)

        # Véhicule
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

        # Notes
        notes = None
        if annotations:
            premiere_annot = annotations[0]
            if len(premiere_annot) > 200:
                notes = premiere_annot[:197] + '...'
            else:
                notes = premiere_annot
            notes = notes.replace("'", "''")

        client = {
            'nom': nom,
            'prenom': None,
            'telephone': tel_clean,
            'statut': statut,
            'vehicule_marque': vehicule_marque,
            'vehicule_modele': vehicule_modele,
            'ca_total': round(ca_total, 2),
            'nombre_interventions': nb_interventions,
            'references_com': com_refs_merged,
            'pannes_frequentes': pannes[:10],
            'modes_envoi_preferes': modes_envoi[:5],
            'notes': notes
        }

        clients_fusion.append(client)

    # Ajouter contacts CSV qui n'étaient pas dans le JSON
    for tel_clean, csv_data in contacts_csv.items():
        if tel_clean in telephones_traites:
            continue

        telephones_traites.add(tel_clean)

        # Supprimer apostrophes dans le nom
        nom_brut = csv_data.get('nom') or tel_clean
        nom = nom_brut.replace("'", " ") if nom_brut else tel_clean
        com_ref = csv_data.get('com_ref')

        client = {
            'nom': nom,
            'prenom': None,
            'telephone': tel_clean,
            'statut': 'commun',
            'vehicule_marque': None,
            'vehicule_modele': None,
            'ca_total': 0,
            'nombre_interventions': 0,
            'references_com': [com_ref] if com_ref else [],
            'pannes_frequentes': [],
            'modes_envoi_preferes': [],
            'notes': None
        }

        clients_fusion.append(client)

    print(f"✅ {len(clients_fusion)} clients fusionnés")
    return clients_fusion

def generer_sql_insert(clients):
    """Génère SQL INSERT pour Supabase"""
    print(f"\n📝 Génération SQL pour {len(clients)} clients...")

    sql_parts = []
    sql_parts.append("-- 🚀 SUPERIA COM2000 - Import clients FUSION CSV + JSON")
    sql_parts.append(f"-- {len(clients)} clients avec références COM fusionnées")
    sql_parts.append(f"-- Généré le {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    sql_parts.append("")
    sql_parts.append("-- Insertion par batch de 500 pour éviter timeout")
    sql_parts.append("")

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
    print("🚀 IMPORT CLIENTS SUPERIA - FUSION CSV + JSON")
    print("=" * 60)

    # Chemins
    csv_file = '/home/superia/appsia/contacts.csv'
    json_file = '/home/superia/appsia/rapport-croisement-complet.json'
    sql_output = '/home/superia/appsia/superia-v01/supabase/import_clients_fusion.sql'

    # Parser CSV
    contacts_csv = parser_contacts_csv(csv_file)

    # Fusionner avec JSON
    clients = fusionner_donnees(contacts_csv, json_file)

    # Stats
    print(f"\n📊 STATISTIQUES:")
    print(f"   Total clients: {len(clients)}")
    print(f"   VIP: {len([c for c in clients if c['statut'] == 'vip'])}")
    print(f"   Intéressant: {len([c for c in clients if c['statut'] == 'intéressant'])}")
    print(f"   Commun: {len([c for c in clients if c['statut'] == 'commun'])}")
    print(f"   CA total estimé: {sum(c['ca_total'] for c in clients):,.0f}€")
    print(f"   Avec véhicule: {len([c for c in clients if c['vehicule_marque']])}")
    print(f"   Avec COM refs: {len([c for c in clients if c['references_com']])}")
    print(f"   Avec multi-COM: {len([c for c in clients if len(c['references_com']) > 1])}")

    # Générer SQL
    sql_content = generer_sql_insert(clients)

    # Sauvegarder
    with open(sql_output, 'w', encoding='utf-8') as f:
        f.write(sql_content)

    print(f"\n✅ Fichier SQL généré: {sql_output}")
    print(f"📦 Taille: {len(sql_content):,} caractères")
    print(f"\n🎯 PROCHAINE ÉTAPE:")
    print(f"   1. Vide la table: cat supabase/reset_clients.sql")
    print(f"   2. Copie le contenu: cat {sql_output}")
    print(f"   3. Va dans Supabase SQL Editor")
    print(f"   4. Colle et Run (peut prendre 10-30 secondes)")
    print(f"   5. Rafraîchis ton app → {len(clients)} clients fusionnés ! 🎉")

if __name__ == '__main__':
    main()
