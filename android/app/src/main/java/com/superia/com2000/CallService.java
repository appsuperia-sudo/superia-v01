package com.superia.com2000;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.GridLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.FrameLayout;

import androidx.core.app.NotificationCompat;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Calendar;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class CallService extends Service {
    private static final String TAG = "SuperiaCallService";
    private static final String CHANNEL_ID = "CallMonitoringChannel";
    private static final String PREFS_NAME = "SuperiaPrefs";

    private WindowManager windowManager;
    private View overlayView;
    private View miniView;
    private android.os.Handler mainHandler;
    private PowerManager.WakeLock screenWakeLock;
    private boolean isOverlayShown = false;
    private boolean isMinimized = false;
    private String currentPhoneNumber = null;

    // V1.2: Données client en mémoire pour l'overlay enrichi
    private String clientNom = null;
    private String clientPrenom = null;
    private String clientStatut = null;
    private String clientVehicule = null;
    private double clientCA = 0;
    private int clientInterventions = 0;
    private String clientDerniereInterv = null;
    private String clientRisque = null;
    private String clientNoteSecurite = null;
    private boolean clientFound = false;

    // V1.2: Éléments UI pour mise à jour dynamique
    private TextView callerNameView = null;

    private final String COLOR_BG = "#0f172a";
    private final String COLOR_BTN_OFF = "#334155";
    private final String COLOR_BTN_ON = "#3b82f6";
    private final String COLOR_ACCENT = "#10b981";

    private String selectedMarque = "";
    private String selectedModele = "";
    private Generation selectedGen = null;
    private String selectedAnnee = "";
    private String selectedSerie = ""; // Nouveau: N° étiquette 96...

    static class Generation {
        String name;
        int start;
        int end;
        Generation(String n, int s, int e) { name = n; start = s; end = e; }
    }

    private Map<String, List<Generation>> generationsMap = new HashMap<>();

    @Override
    public void onCreate() {
        super.onCreate();
        initGenerationsData();
        createNotificationChannel();
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        mainHandler = new android.os.Handler(android.os.Looper.getMainLooper());
    }

    private void initGenerationsData() {
        generationsMap.put("206", Arrays.asList(
            new Generation("Ph 1 (98-03)", 1998, 2003), 
            new Generation("Ph 2 (03-09)", 2003, 2009), 
            new Generation("206+ (09-15)", 2009, 2015)
        ));
        generationsMap.put("207", Arrays.asList(new Generation("Unique (06-14)", 2006, 2014)));
        generationsMap.put("208", Arrays.asList(new Generation("Gen 1 (12-19)", 2012, 2019), new Generation("Gen 2 (19-26)", 2019, 2026)));
        generationsMap.put("307", Arrays.asList(new Generation("Ph 1 (01-05)", 2001, 2005), new Generation("Ph 2 (05-08)", 2005, 2008)));
        generationsMap.put("308", Arrays.asList(new Generation("Gen 1 (07-13)", 2007, 2013), new Generation("Gen 2 (13-21)", 2013, 2021), new Generation("Gen 3 (21-26)", 2021, 2026)));
        generationsMap.put("C3", Arrays.asList(new Generation("G1 P1 (02-05)", 2002, 2005), new Generation("G1 P2 (05-09)", 2005, 2009), new Generation("G2 (09-16)", 2009, 2016), new Generation("G3 (16-26)", 2016, 2026)));
        generationsMap.put("Berlingo", Arrays.asList(new Generation("G1 (02-08)", 2002, 2008), new Generation("G2 (08-18)", 2008, 2018), new Generation("G3 (18-26)", 2018, 2026)));
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String state = intent != null ? intent.getStringExtra("state") : null;
        String number = intent != null ? intent.getStringExtra("number") : null;
        String action = intent != null ? intent.getAction() : null;

        if (number != null) currentPhoneNumber = number;

        // V1.2: Recevoir données client enrichies pour mise à jour de l'overlay
        if ("UPDATE_OVERLAY_CLIENT".equals(action)) {
            updateOverlayWithClientData(intent);
            return START_NOT_STICKY;
        }

        // V1.1.206: Overlay natif DÉSACTIVÉ - IncomingCallPage (React) gère le workflow
        // CallService reste uniquement pour le ForegroundService (requis Android 14+)
        Log.d(TAG, "📞 État appel: " + state + " | Overlay natif désactivé, React gère");

        // V1.2: Reset données client en fin d'appel (idle)
        if ("idle".equals(state)) {
            clientFound = false;
            clientNom = null;
            clientPrenom = null;
            clientStatut = null;
            clientVehicule = null;
            clientCA = 0;
            clientInterventions = 0;
            clientRisque = null;
            clientNoteSecurite = null;
        }

        startForeground(1, buildNotification(currentPhoneNumber));
        return START_NOT_STICKY;
    }

    private void showInteractiveForm(final String phoneNumber) {
        if (isOverlayShown && !isMinimized) return;
        if (isMinimized) hideMiniView();

        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
                (int) (getResources().getDisplayMetrics().widthPixels * 0.95),
                WindowManager.LayoutParams.WRAP_CONTENT,
                (Build.VERSION.SDK_INT >= 26) ? 2038 : 2003,
                WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
                PixelFormat.TRANSLUCENT
        );
        params.gravity = Gravity.CENTER;

        final FrameLayout frame = new FrameLayout(this);
        frame.setBackground(getStyledBackground(COLOR_BG));

        final LinearLayout root = new LinearLayout(this);
        root.setOrientation(1); root.setPadding(30, 120, 30, 50);

        // Si client non trouvé (ou première fois), afficher les 3 choix
        if (!clientFound) {
            TextView title = createHeaderText("QUALIFIER L'APPEL", Color.WHITE, 18, true);
            title.setPadding(0, 0, 0, 40);
            root.addView(title);

            LinearLayout choiceRow = new LinearLayout(this);
            choiceRow.setOrientation(LinearLayout.VERTICAL);
            
            Button btnClient = createStyledButton("👤 NOUVEAU CLIENT", "#10b981");
            btnClient.setPadding(0, 40, 0, 40);
            btnClient.setOnClickListener(v -> {
                root.removeAllViews();
                renderFullForm(root, phoneNumber, frame);
            });
            
            Button btnIgnorer = createStyledButton("🔇 IGNORER", "#64748b");
            btnIgnorer.setOnClickListener(v -> stopSelfWithDelay());
            
            Button btnSpam = createStyledButton("🚫 SIGNALER SPAM", "#ef4444");
            btnSpam.setOnClickListener(v -> {
                // Notifier le spam au JS
                CallEventStore store = new CallEventStore(this);
                store.saveOverlayChoice(phoneNumber, "spam");
                stopSelfWithDelay();
            });

            choiceRow.addView(btnClient);
            View spacer1 = new View(this); spacer1.setLayoutParams(new LinearLayout.LayoutParams(1, 20));
            choiceRow.addView(spacer1);
            choiceRow.addView(btnIgnorer);
            View spacer2 = new View(this); spacer2.setLayoutParams(new LinearLayout.LayoutParams(1, 20));
            choiceRow.addView(spacer2);
            choiceRow.addView(btnSpam);
            
            root.addView(choiceRow);
        } else {
            // Client déjà connu, afficher directement le formulaire avec ses infos
            renderFullForm(root, phoneNumber, frame);
        }

        ScrollView scroll = new ScrollView(this);
        scroll.addView(root); frame.addView(scroll);
        addWindowControls(frame);

        overlayView = frame; windowManager.addView(overlayView, params); isOverlayShown = true; isMinimized = false;
    }

    private void renderFullForm(final LinearLayout root, String phoneNumber, final FrameLayout frame) {
        // Mettre à jour les params du window pour que ça puisse s'agrandir
        WindowManager.LayoutParams lp = (WindowManager.LayoutParams) overlayView.getLayoutParams();
        lp.height = (int) (getResources().getDisplayMetrics().heightPixels * 0.85);
        windowManager.updateViewLayout(overlayView, lp);

        // Header COM
        final TextView head = createHeaderText(getNextComId(), Color.WHITE, 24, true);
        root.addView(head);
        
        callerNameView = createHeaderText(phoneNumber, Color.LTGRAY, 14, false);
        root.addView(callerNameView);

        // Section données client enrichies
        LinearLayout clientInfoSection = new LinearLayout(this);
        clientInfoSection.setOrientation(LinearLayout.VERTICAL);
        clientInfoSection.setPadding(0, 15, 0, 15);
        clientInfoSection.setTag("clientInfoSection");
        if (clientFound) {
            addClientInfoRows(clientInfoSection);
        }
        root.addView(clientInfoSection);

        final LinearLayout mCont = createSection(false);
        final LinearLayout gCont = createSection(false);
        final LinearLayout yCont = createSection(false);
        final LinearLayout rCont = createSection(false);

        // 1. MARQUE
        addSectionLabel(root, "1. MARQUE");
        final GridLayout gridM = createGrid(3);
        String[] brands = {"Peugeot", "Citroën", "DS", "Fiat", "✏️ SAISIE"};
        for (String m : brands) {
            Button b = createStyledButton(m, COLOR_BTN_OFF);
            b.setOnClickListener(v -> {
                resetGridColors(gridM); b.setBackground(getStyledBackground(COLOR_BTN_ON));
                if (m.equals("✏️ SAISIE")) addManualInput(root, "MARQUE", val -> { selectedMarque = val; showModels(mCont, gCont, yCont, rCont); });
                else { selectedMarque = m; showModels(mCont, gCont, yCont, rCont); }
            });
            gridM.addView(b);
        }
        root.addView(gridM); root.addView(mCont); root.addView(gCont); root.addView(yCont); root.addView(rCont);

        buildFinalSection(rCont);
    }

    private void showModels(LinearLayout mCont, LinearLayout gCont, LinearLayout yCont, LinearLayout rCont) {
        mCont.removeAllViews(); mCont.setVisibility(View.VISIBLE); gCont.setVisibility(8); yCont.setVisibility(8); rCont.setVisibility(8);
        addSectionLabel(mCont, "2. MODÈLE");
        GridLayout grid = createGrid(3);
        List<String> list = getModels(selectedMarque);
        for (String m : list) {
            Button b = createStyledButton(m, COLOR_BTN_OFF);
            b.setOnClickListener(v -> { selectedModele = m; resetGridColors(grid); b.setBackground(getStyledBackground(COLOR_BTN_ON)); showGens(gCont, yCont, rCont); });
            grid.addView(b);
        }
        Button opt = createStyledButton("✏️ AUTRE", COLOR_BTN_OFF);
        opt.setOnClickListener(v -> addManualInput(mCont, "MODÈLE", val -> { selectedModele = val; showGens(gCont, yCont, rCont); }));
        grid.addView(opt); mCont.addView(grid);
    }

    private void showGens(LinearLayout gCont, LinearLayout yCont, LinearLayout rCont) {
        gCont.removeAllViews(); gCont.setVisibility(View.VISIBLE); yCont.setVisibility(8); rCont.setVisibility(8);
        addSectionLabel(gCont, "3. PHASE");
        GridLayout grid = createGrid(1);
        List<Generation> gens = generationsMap.get(selectedModele);
        if (gens != null) {
            for (Generation g : gens) {
                Button b = createStyledButton(g.name, COLOR_BTN_OFF);
                b.setOnClickListener(v -> { selectedGen = g; resetGridColors(grid); b.setBackground(getStyledBackground(COLOR_BTN_ON)); showYears(yCont, rCont); });
                grid.addView(b);
            }
        }
        Button skip = createStyledButton("AUTRE / SAUTER", COLOR_BTN_OFF);
        skip.setOnClickListener(v -> { selectedGen = null; showYears(yCont, rCont); });
        grid.addView(skip); gCont.addView(grid);
    }

    private void showYears(LinearLayout yCont, LinearLayout rCont) {
        yCont.removeAllViews(); yCont.setVisibility(View.VISIBLE); rCont.setVisibility(8);
        addSectionLabel(yCont, "4. ANNÉE");
        GridLayout grid = createGrid(4);
        int s = (selectedGen!=null)?selectedGen.start:2000; int e = (selectedGen!=null)?selectedGen.end:Calendar.getInstance().get(Calendar.YEAR);
        for (int i=s; i<=e; i++) {
            final String y = String.valueOf(i);
            Button b = createStyledButton(y, COLOR_BTN_OFF);
            b.setOnClickListener(v -> { selectedAnnee = y; resetGridColors(grid); b.setBackground(getStyledBackground(COLOR_BTN_ON)); rCont.setVisibility(View.VISIBLE); });
            grid.addView(b);
        }
        yCont.addView(grid);
    }

    private String selectedCp = "";
    private int ratingComm = 0;
    private int ratingInterest = 0;

    private void buildFinalSection(LinearLayout r) {
        addSectionLabel(r, "5. N° SÉRIE / ÉTIQUETTE (96...)");
        addManualInput(r, "Numéro de série", val -> { selectedSerie = val; });

        addSectionLabel(r, "6. CODE POSTAL");
        addManualInput(r, "Code Postal", val -> { selectedCp = val; });

        addSectionLabel(r, "7. DÉFAUTS");
        final GridLayout gd = createGrid(4);
        final List<String> checkedDefauts = new ArrayList<>();

        // Liste des codes de base
        String[] codes = {"Cl", "Fx", "@", "@~", "Kx", "CV", "ESP", "HP", "AntiD", "CR", "RV"};
        
        for (final String c : codes) {
            final Button b = createStyledButton(c, COLOR_BTN_OFF);
            b.setOnClickListener(v -> {
                if (checkedDefauts.contains(c)) {
                    checkedDefauts.remove(c);
                    b.setBackground(getStyledBackground(COLOR_BTN_OFF));
                } else {
                    checkedDefauts.add(c);
                    b.setBackground(getStyledBackground(COLOR_BTN_ON));
                }
            });
            gd.addView(b);
        }

        // Boutons à choix multiples (Av/Ar)
        String[] multiCodes = {"AntiB", "Eg", "Lg"};
        for (final String base : multiCodes) {
            final LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.VERTICAL);
            GridLayout.LayoutParams lp = new GridLayout.LayoutParams();
            lp.columnSpec = GridLayout.spec(GridLayout.UNDEFINED, 1f);
            row.setLayoutParams(lp);

            final Button bMain = createStyledButton(base, COLOR_BTN_OFF);
            final LinearLayout subRow = new LinearLayout(this);
            subRow.setOrientation(LinearLayout.HORIZONTAL);
            subRow.setVisibility(View.GONE);

            final Button bAv = createStyledSubButton("Av");
            final Button bAr = createStyledSubButton("Ar");

            bMain.setOnClickListener(v -> {
                boolean isOpening = subRow.getVisibility() == View.GONE;
                subRow.setVisibility(isOpening ? View.VISIBLE : View.GONE);
                bMain.setBackground(getStyledBackground(isOpening ? COLOR_BTN_ON : COLOR_BTN_OFF));
                if (!isOpening) {
                    checkedDefauts.remove(base + " Av");
                    checkedDefauts.remove(base + " Ar");
                    bAv.setBackground(getStyledBackground("#475569"));
                    bAr.setBackground(getStyledBackground("#475569"));
                }
            });

            bAv.setOnClickListener(v -> {
                String tag = base + " Av";
                if (checkedDefauts.contains(tag)) {
                    checkedDefauts.remove(tag);
                    bAv.setBackground(getStyledBackground("#475569"));
                } else {
                    checkedDefauts.add(tag);
                    bAv.setBackground(getStyledBackground(COLOR_ACCENT));
                }
            });

            bAr.setOnClickListener(v -> {
                String tag = base + " Ar";
                if (checkedDefauts.contains(tag)) {
                    checkedDefauts.remove(tag);
                    bAr.setBackground(getStyledBackground("#475569"));
                } else {
                    checkedDefauts.add(tag);
                    bAr.setBackground(getStyledBackground(COLOR_ACCENT));
                }
            });

            subRow.addView(bAv); subRow.addView(bAr);
            row.addView(bMain); row.addView(subRow);
            gd.addView(row);
        }

        // Bouton Ajout (RV / ODB)
        final LinearLayout rowAjout = new LinearLayout(this);
        rowAjout.setOrientation(LinearLayout.VERTICAL);
        final Button bAjout = createStyledButton("Ajout", COLOR_BTN_OFF);
        final LinearLayout subAjout = new LinearLayout(this);
        subAjout.setOrientation(LinearLayout.HORIZONTAL);
        subAjout.setVisibility(View.GONE);
        final Button bRV = createStyledSubButton("RV");
        final Button bODB = createStyledSubButton("ODB");

        bAjout.setOnClickListener(v -> {
            boolean isOpening = subAjout.getVisibility() == View.GONE;
            subAjout.setVisibility(isOpening ? View.VISIBLE : View.GONE);
            bAjout.setBackground(getStyledBackground(isOpening ? COLOR_BTN_ON : COLOR_BTN_OFF));
        });

        bRV.setOnClickListener(v -> toggleTag(checkedDefauts, "Ajout RV", bRV));
        bODB.setOnClickListener(v -> toggleTag(checkedDefauts, "Ajout ODB", bODB));

        subAjout.addView(bRV); subAjout.addView(bODB);
        rowAjout.addView(bAjout); rowAjout.addView(subAjout);
        gd.addView(rowAjout);

        r.addView(gd);

        Button s = createStyledButton("ENREGISTRER", COLOR_ACCENT);
        s.setOnClickListener(v -> {
            CallEventStore store = new CallEventStore(this);
            String phaseName = (selectedGen != null) ? selectedGen.name : "";
            store.saveFormData(getNextComId(), currentPhoneNumber, selectedMarque, selectedModele, selectedAnnee, phaseName, selectedSerie, selectedCp, new org.json.JSONArray(checkedDefauts).toString(), 0, 0);
            incrementComId();
            stopSelfWithDelay();
        });
        r.addView(s);
    }

    private Button createStyledSubButton(String t) {
        Button b = createStyledButton(t, "#475569");
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, 80, 1f);
        lp.setMargins(2, 2, 2, 2);
        b.setLayoutParams(lp);
        b.setTextSize(10);
        return b;
    }

    private void toggleTag(List<String> list, String tag, Button b) {
        if (list.contains(tag)) {
            list.remove(tag);
            b.setBackground(getStyledBackground("#475569"));
        } else {
            list.add(tag);
            b.setBackground(getStyledBackground(COLOR_ACCENT));
        }
    }

    private void addWindowControls(FrameLayout frame) {
        Button min = createStyledButton("➖", "#475569");
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(110, 110); lp.gravity = Gravity.TOP|Gravity.LEFT; lp.setMargins(20,20,0,0);
        min.setLayoutParams(lp); min.setOnClickListener(v -> minimize());
        frame.addView(min);

        Button cls = createStyledButton("X", "#ef4444");
        FrameLayout.LayoutParams rp = new FrameLayout.LayoutParams(110, 110); rp.gravity = Gravity.TOP|Gravity.RIGHT; rp.setMargins(0,20,20,0);
        cls.setLayoutParams(rp); cls.setOnClickListener(v -> stopSelfWithDelay());
        frame.addView(cls);
    }

    // --- HELPERS ---
    private List<String> getModels(String b) {
        if (b.equals("Peugeot")) return Arrays.asList("206", "207", "208", "307", "308", "3008", "Partner");
        if (b.equals("Citroën")) return Arrays.asList("C2", "C3", "C4", "Berlingo");
        return new ArrayList<>();
    }
    private void addManualInput(LinearLayout p, String l, final InputCallback c) {
        EditText et = new EditText(this); et.setHint("Saisir " + l); et.setTextColor(-1); et.setBackground(getStyledBackground("#1e293b"));
        p.addView(et); et.requestFocus(); et.setOnFocusChangeListener((v,h) -> { if(!h) c.onInput(et.getText().toString()); });
    }
    interface InputCallback { void onInput(String v); }
    private Button createStyledButton(String t, String c) { Button b = new Button(this); b.setText(t); b.setAllCaps(false); b.setTextColor(-1); b.setBackground(getStyledBackground(c)); return b; }
    private View createToggleButton(String t) { Button b = createStyledButton(t, COLOR_BTN_OFF); b.setOnClickListener(v -> { b.setTag(b.getTag()==null?"on":null); b.setBackground(getStyledBackground(b.getTag()==null?COLOR_BTN_OFF:COLOR_BTN_ON)); }); return b; }
    private GridLayout createGrid(int c) { GridLayout g = new GridLayout(this); g.setColumnCount(c); return g; }
    private GradientDrawable getStyledBackground(String c) { GradientDrawable gd = new GradientDrawable(); gd.setColor(Color.parseColor(c)); gd.setCornerRadius(25); return gd; }
    private void resetGridColors(View p) { if (p instanceof ViewGroup) { ViewGroup vg = (ViewGroup) p; for (int i=0; i<vg.getChildCount(); i++) vg.getChildAt(i).setBackground(getStyledBackground(COLOR_BTN_OFF)); } }
    private TextView createHeaderText(String t, int cl, int s, boolean bl) { TextView tv = new TextView(this); tv.setText(t); tv.setTextColor(cl); tv.setTextSize(s); tv.setGravity(1); if(bl) tv.setTypeface(null, 1); return tv; }
    private LinearLayout createSection(boolean v) { LinearLayout l = new LinearLayout(this); l.setOrientation(1); l.setVisibility(v?0:8); return l; }
    private void addSectionLabel(LinearLayout r, String t) { TextView tv = new TextView(this); tv.setText(t); tv.setTextColor(Color.parseColor("#94a3b8")); tv.setTextSize(11); tv.setPadding(0, 30, 0, 10); r.addView(tv); }
    private String getNextComId() { SharedPreferences p = getSharedPreferences(PREFS_NAME, 0); return "COM " + (p.getInt("last_com_id", 4160) + 1); }
    private void incrementComId() { SharedPreferences p = getSharedPreferences(PREFS_NAME, 0); p.edit().putInt("last_com_id", p.getInt("last_com_id", 4160) + 1).apply(); }
    private void minimize() { if (overlayView!=null) windowManager.removeView(overlayView); isOverlayShown=false; showMini(); }
    private void showMini() { WindowManager.LayoutParams p = new WindowManager.LayoutParams(160, 160, (Build.VERSION.SDK_INT>=26)?2038:2003, 8, -3); p.gravity = Gravity.TOP|Gravity.RIGHT; p.y = 300; Button m = createStyledButton("➕", COLOR_BTN_ON); m.setOnClickListener(v -> showInteractiveForm(currentPhoneNumber)); miniView=m; windowManager.addView(miniView, p); isMinimized=true; }
    private void hideMiniView() { if(miniView!=null) windowManager.removeView(miniView); miniView=null; }
    private void stopSelfWithDelay() { hideMiniView(); if (isOverlayShown && overlayView!=null) windowManager.removeView(overlayView); isOverlayShown=false; stopForeground(true); stopSelf(); }
    private Notification buildNotification(String n) { return new NotificationCompat.Builder(this, CHANNEL_ID).setContentTitle("Superia").setSmallIcon(android.R.drawable.ic_menu_call).setPriority(-1).build(); }
    private void createNotificationChannel() { if (Build.VERSION.SDK_INT >= 26) ((NotificationManager)getSystemService("notification")).createNotificationChannel(new NotificationChannel(CHANNEL_ID, "Superia", 2)); }
    @Override public IBinder onBind(Intent i) { return null; }

    // --- V1.2 DATA ENRICHMENT ---

    /**
     * V1.2: Met à jour l'overlay avec les données client enrichies depuis Supabase.
     * Appelé via Intent depuis CallManagerPlugin.updateOverlayClientData().
     */
    private void updateOverlayWithClientData(Intent intent) {
        clientFound = intent.getBooleanExtra("found", false);
        clientNom = intent.getStringExtra("nom");
        clientPrenom = intent.getStringExtra("prenom");
        clientStatut = intent.getStringExtra("statut");
        String marque = intent.getStringExtra("vehiculeMarque");
        String modele = intent.getStringExtra("vehiculeModele");
        int annee = intent.getIntExtra("vehiculeAnnee", 0);
        clientVehicule = buildVehiculeString(marque, modele, annee);
        clientCA = intent.getDoubleExtra("caTotal", 0);
        clientInterventions = intent.getIntExtra("nombreInterventions", 0);
        clientRisque = intent.getStringExtra("risqueArnaque");
        clientNoteSecurite = intent.getStringExtra("noteSecurite");

        Log.d(TAG, "📋 Client data: " + clientNom + " | " + clientVehicule + " | CA=" + clientCA);

        // Si overlay déjà affiché, le mettre à jour en place
        if (isOverlayShown && overlayView != null) {
            mainHandler.post(() -> refreshOverlayContent());
        }
    }

    private String buildVehiculeString(String marque, String modele, int annee) {
        StringBuilder sb = new StringBuilder();
        if (marque != null && !marque.isEmpty()) sb.append(marque);
        if (modele != null && !modele.isEmpty()) {
            if (sb.length() > 0) sb.append(" ");
            sb.append(modele);
        }
        if (annee > 0) sb.append(" (").append(annee).append(")");
        return sb.length() > 0 ? sb.toString() : null;
    }

    /**
     * V1.2: Rafraîchit le contenu de l'overlay en place (sans le recréer).
     */
    private void refreshOverlayContent() {
        if (overlayView == null || !isOverlayShown) return;

        try {
            // Mettre à jour le nom
            if (callerNameView != null && clientFound && clientNom != null) {
                String fullName = clientNom;
                if (clientPrenom != null && !clientPrenom.isEmpty()) {
                    fullName += " " + clientPrenom;
                }
                callerNameView.setText(fullName);

                // Changer couleur selon statut
                if ("vip".equals(clientStatut)) {
                    callerNameView.setTextColor(Color.parseColor("#FBBF24")); // Amber-400
                } else if ("negatif".equals(clientStatut)) {
                    callerNameView.setTextColor(Color.parseColor("#EF4444")); // Red-400
                }
            }

            // Mettre à jour la section infos client
            View clientSection = overlayView.findViewWithTag("clientInfoSection");
            if (clientSection instanceof LinearLayout) {
                addClientInfoRows((LinearLayout) clientSection);
            }

            Log.d(TAG, "✨ Overlay enrichi avec données client");
        } catch (Exception e) {
            Log.e(TAG, "❌ Erreur refresh overlay: " + e.getMessage());
        }
    }

    private void addClientInfoRows(LinearLayout container) {
        container.removeAllViews();

        // Véhicule
        if (clientVehicule != null && !clientVehicule.isEmpty()) {
            addInfoRow(container, "🚗", clientVehicule, "#60A5FA"); // Blue-400
        }

        // CA Total
        if (clientCA > 0) {
            String caFormatted = String.format("CA: %.0f €", clientCA);
            addInfoRow(container, "💰", caFormatted, "#FBBF24"); // Amber-400
        }

        // Interventions
        if (clientInterventions > 0) {
            String intervText = clientInterventions + " intervention" + (clientInterventions > 1 ? "s" : "");
            addInfoRow(container, "🔧", intervText, "#A78BFA"); // Purple-400
        }

        // Risque
        if (clientRisque != null && !clientRisque.isEmpty() && !"Faible".equals(clientRisque)) {
            String riskColor = "#EF4444"; // Rouge par défaut
            if ("Moyen".equals(clientRisque)) riskColor = "#F59E0B";
            addInfoRow(container, "⚠️", "Risque: " + clientRisque, riskColor);
        }

        // Note sécurité
        if (clientNoteSecurite != null && !clientNoteSecurite.isEmpty()) {
            addInfoRow(container, "🛡️", clientNoteSecurite, "#F87171"); // Red-400
        }
    }

    private void addInfoRow(LinearLayout container, String icon, String text, String colorHex) {
        TextView row = new TextView(this);
        row.setText(icon + "  " + text);
        row.setTextColor(Color.parseColor(colorHex));
        row.setTextSize(13);
        row.setGravity(Gravity.CENTER);
        row.setPadding(0, 2, 0, 2);
        container.addView(row);
    }
}
