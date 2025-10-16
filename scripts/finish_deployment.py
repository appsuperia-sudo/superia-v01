#!/usr/bin/env python3
"""
Script de finalisation du déploiement SUPERIA V1.1
Exécute automatiquement :
1. Configuration du bucket Storage 'calls'
2. Insertion des données test
"""

import os
import sys
import subprocess

# Couleurs pour la console
class Colors:
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    BLUE = '\033[94m'
    BOLD = '\033[1m'
    END = '\033[0m'

def print_step(step, message):
    print(f"\n{Colors.BOLD}{Colors.BLUE}[{step}]{Colors.END} {message}")

def print_success(message):
    print(f"{Colors.GREEN}✅ {message}{Colors.END}")

def print_error(message):
    print(f"{Colors.RED}❌ {message}{Colors.END}")

def print_warning(message):
    print(f"{Colors.YELLOW}⚠️  {message}{Colors.END}")

def execute_sql_file(file_path, description):
    """Exécute un fichier SQL via psql"""
    print_step("SQL", f"Exécution: {description}")

    if not os.path.exists(file_path):
        print_error(f"Fichier introuvable: {file_path}")
        return False

    # Vérifier que SUPABASE_ACCESS_TOKEN existe
    token = os.environ.get('SUPABASE_ACCESS_TOKEN')
    if not token:
        print_error("Variable SUPABASE_ACCESS_TOKEN non définie")
        print_warning("Veuillez exécuter: export SUPABASE_ACCESS_TOKEN='votre_token'")
        return False

    # Construire URL de connexion
    db_url = f"postgresql://postgres.wxkxxikbnmhljwnhxgot:{token}@aws-0-eu-central-1.pooler.supabase.com:6543/postgres"

    # Chercher psql
    psql_paths = [
        '/tmp/pgsql/bin/psql',
        '/usr/bin/psql',
        '/usr/local/bin/psql',
        'psql'
    ]

    psql_cmd = None
    for path in psql_paths:
        if os.path.exists(path) or subprocess.run(['which', path], capture_output=True).returncode == 0:
            psql_cmd = path
            break

    if not psql_cmd:
        print_error("psql non trouvé")
        print_warning(f"Veuillez exécuter manuellement dans Supabase SQL Editor:")
        print_warning(f"  {file_path}")
        return False

    # Exécuter
    try:
        result = subprocess.run(
            [psql_cmd, db_url, '-f', file_path],
            capture_output=True,
            text=True,
            timeout=120
        )

        if result.returncode == 0:
            print_success(f"{description} - OK")
            if result.stdout:
                print(result.stdout)
            return True
        else:
            print_error(f"{description} - ERREUR")
            if result.stderr:
                print(result.stderr)
            return False

    except subprocess.TimeoutExpired:
        print_error("Timeout (120s dépassé)")
        return False
    except Exception as e:
        print_error(f"Erreur: {e}")
        return False

def main():
    print(f"\n{Colors.BOLD}{'='*60}{Colors.END}")
    print(f"{Colors.BOLD}🚀 FINALISATION DÉPLOIEMENT SUPERIA V1.1{Colors.END}")
    print(f"{Colors.BOLD}{'='*60}{Colors.END}\n")

    base_dir = '/home/superia/appsia/superia-v01/supabase'

    # Étape 1: Storage bucket
    print_step("1/2", "Configuration bucket Storage 'calls'")
    storage_file = os.path.join(base_dir, 'setup_storage_bucket.sql')
    if not execute_sql_file(storage_file, "Bucket Storage + Policies RLS"):
        print_warning("Vous devrez créer le bucket manuellement dans Supabase Dashboard → Storage")
        print_warning("Nom: calls, Public: Non")
        print_warning(f"Puis exécuter: {storage_file}")

    # Étape 2: Données test
    print_step("2/2", "Insertion données test enrichies")
    test_data_file = os.path.join(base_dir, 'INSERT_TEST_DATA_ENRICHED.sql')
    if execute_sql_file(test_data_file, "Données test (clients, spam, commandes, annonces)"):
        print_success("Données test insérées avec succès")
    else:
        print_warning(f"Exécutez manuellement: {test_data_file}")

    # Résumé final
    print(f"\n{Colors.BOLD}{'='*60}{Colors.END}")
    print(f"{Colors.BOLD}✅ DÉPLOIEMENT TERMINÉ !{Colors.END}")
    print(f"{Colors.BOLD}{'='*60}{Colors.END}\n")

    print(f"{Colors.GREEN}🎯 Fonctionnalités disponibles:{Colors.END}")
    print("  📞 Détection téléphone enrichie (type, région, pays, tarification)")
    print("  🚨 Détection spam automatique IA")
    print("  📊 40+ mots-clés spam détectés")
    print("  🔒 Blocage automatique après 3 signalements")
    print("  📦 Gestion stock commandes")
    print("  📢 Gestion annonces multi-plateformes")
    print("  🎵 Storage enregistrements audio")

    print(f"\n{Colors.BLUE}📚 Fichiers créés:{Colors.END}")
    print(f"  {storage_file}")
    print(f"  {test_data_file}")

    print(f"\n{Colors.YELLOW}🔧 Pour tester:{Colors.END}")
    print("  -- Tester détection spam dans transcription")
    print("  SELECT * FROM detect_spam_in_transcription(")
    print("    'Bonjour, panneaux solaires gratuits avec subventions état'")
    print("  );")
    print()
    print("  -- Voir liste noire spam")
    print("  SELECT * FROM spam_liste_noire;")
    print()
    print("  -- Voir clients avec détection téléphone")
    print("  SELECT nom, telephone, telephone_type, telephone_pays, telephone_region")
    print("  FROM clients WHERE telephone IS NOT NULL;")
    print()

if __name__ == '__main__':
    main()
