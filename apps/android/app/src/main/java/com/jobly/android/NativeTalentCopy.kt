package com.jobly.android

/** Six explicit languages, matched by stable French keys. Brand names are unchanged. */
internal object NativeTalentCopy {
    val languages=setOf("fr","en","ar","pt","es","sw")
    private val rows=mapOf(
        "Chargement du portrait…" to listOf("Loading portrait…","يجري تحميل الصورة…","A carregar o retrato…","Cargando retrato…","Picha inapakiwa…"),
        "Réessayer de charger le portrait" to listOf("Retry loading portrait","إعادة تحميل الصورة","Voltar a carregar o retrato","Volver a cargar el retrato","Jaribu kupakia picha tena"),
        "Bienvenue sur JOBLY Talent" to listOf("Welcome to JOBLY Talent","مرحبًا بك في JOBLY Talent","Boas-vindas ao JOBLY Talent","Te damos la bienvenida a JOBLY Talent","Karibu JOBLY Talent"),
        "Explorer les offres" to listOf("Explore jobs","استكشف الوظائف","Explorar vagas","Explorar ofertas","Chunguza nafasi za kazi"),
        "Réessayer" to listOf("Try again","إعادة المحاولة","Tentar novamente","Reintentar","Jaribu tena"),
        "Visibilité du profil" to listOf("Profile visibility","ظهور الملف الشخصي","Visibilidade do perfil","Visibilidad del perfil","Mwonekano wa wasifu"),
        "Appareils connectés" to listOf("Connected devices","الأجهزة المتصلة","Dispositivos ligados","Dispositivos conectados","Vifaa vilivyounganishwa"),
        "Compatibilité" to listOf("Match","التوافق","Compatibilidade","Compatibilidad","Ulinganifu"),
        "Mon parcours" to listOf("My career","مسيرتي المهنية","A minha carreira","Mi carrera","Taaluma yangu"),
        "Bilan de carrière" to listOf("Career overview","ملخص المسيرة المهنية","Resumo da carreira","Resumen profesional","Muhtasari wa taaluma"),
        "Étapes de carrière" to listOf("Career roadmap","مراحل المسيرة المهنية","Etapas da carreira","Etapas profesionales","Hatua za taaluma"),
        "Axes de progression" to listOf("Development areas","مجالات التطوير","Áreas de desenvolvimento","Áreas de mejora","Maeneo ya maendeleo"),
        "Radar des offres" to listOf("Opportunity radar","رادار الوظائف","Radar de vagas","Radar de ofertas","Rada ya nafasi za kazi"),
        "Explorer" to listOf("Explore","استكشاف","Explorar","Explorar","Chunguza"),
        "Mon profil" to listOf("My profile","ملفي الشخصي","O meu perfil","Mi perfil","Wasifu wangu"),
        "Mon compte" to listOf("My account","حسابي","A minha conta","Mi cuenta","Akaunti yangu"),
        "Paramètres et sauvegarde" to listOf("Settings and backup","الإعدادات والنسخ الاحتياطي","Definições e cópia de segurança","Ajustes y copia de seguridad","Mipangilio na nakala rudufu"),
        "Notifications" to listOf("Notifications","الإشعارات","Notificações","Notificaciones","Arifa"),
        "Aide et support" to listOf("Help and support","المساعدة والدعم","Ajuda e suporte","Ayuda y soporte","Msaada na usaidizi"),
        "Changer d’espace" to listOf("Switch workspace","تغيير المساحة","Mudar de espaço","Cambiar de espacio","Badilisha nafasi"),
        "Ouvrir la navigation" to listOf("Open navigation","فتح التنقل","Abrir navegação","Abrir navegación","Fungua urambazaji"),
        "Bons plans" to listOf("Good deals","العروض المميزة","Boas oportunidades","Buenas oportunidades","Fursa nzuri"),
        "Communauté" to listOf("Community","المجتمع","Comunidade","Comunidad","Jumuiya"),
        "Événements" to listOf("Events","الفعاليات","Eventos","Eventos","Matukio"),
        "Marché de l’emploi" to listOf("Labour market","سوق العمل","Mercado de trabalho","Mercado laboral","Soko la ajira"),
        "Mon abonnement" to listOf("Subscription","اشتراكي","A minha subscrição","Mi suscripción","Usajili wangu"),
        "Aide et assistance" to listOf("Help and support","المساعدة والدعم","Ajuda e assistência","Ayuda y asistencia","Msaada na usaidizi"),
        "Hors connexion" to listOf("Offline","دون اتصال","Sem ligação","Sin conexión","Bila mtandao"),
        "Autres options" to listOf("More options","خيارات أخرى","Mais opções","Más opciones","Chaguo zaidi"),
        "Retour à l’accueil complet" to listOf("Back to full home","العودة إلى الصفحة الرئيسية الكاملة","Voltar ao início completo","Volver al inicio completo","Rudi kwenye ukurasa kamili wa mwanzo"),
        "Chargement…" to listOf("Loading…","جارٍ التحميل…","A carregar…","Cargando…","Inapakia…"),
        "Bonjour" to listOf("Welcome","مرحبًا","Olá","Hola","Habari"),
        "Votre carrière mérite un vrai copilote." to listOf("Your career deserves a real copilot.","مسيرتك المهنية تستحق مساعدًا حقيقيًا.","A sua carreira merece um verdadeiro copiloto.","Tu carrera merece un verdadero copiloto.","Taaluma yako inastahili msaidizi wa kweli."),
        "Parler à J’IA" to listOf("Talk to J’IA","تحدث إلى J’IA","Falar com J’IA","Hablar con J’IA","Zungumza na J’IA"),
        "Votre portrait de profil" to listOf("Your profile portrait","صورتك الشخصية","O seu retrato de perfil","Tu retrato de perfil","Picha yako ya wasifu"),
        "Rechercher une offre" to listOf("Search jobs","البحث عن وظيفة","Pesquisar vagas","Buscar ofertas","Tafuta kazi"),
        "Chercher" to listOf("Search","بحث","Pesquisar","Buscar","Tafuta"),
        "Voir mes crédits" to listOf("See my credits","عرض رصيدي","Ver os meus créditos","Ver mis créditos","Angalia salio langu"),
        "Fermer" to listOf("Dismiss","إغلاق","Fechar","Cerrar","Funga"),
        "Offres disponibles" to listOf("Available jobs","الوظائف المتاحة","Vagas disponíveis","Ofertas disponibles","Nafasi za kazi zilizopo"),
        "Candidatures envoyées" to listOf("Applications sent","الطلبات المرسلة","Candidaturas enviadas","Candidaturas enviadas","Maombi yaliyotumwa"),
        "Profil professionnel" to listOf("Professional profile","الملف المهني","Perfil profissional","Perfil profesional","Wasifu wa kitaaluma"),
        "Indisponible" to listOf("Unavailable","غير متاح","Indisponível","No disponible","Haipatikani"),
        "Offres recommandées" to listOf("Recommended jobs","الوظائف الموصى بها","Vagas recomendadas","Ofertas recomendadas","Kazi zinazopendekezwa"),
        "Recommandations indisponibles" to listOf("Recommendations unavailable","التوصيات غير متاحة","Recomendações indisponíveis","Recomendaciones no disponibles","Mapendekezo hayapatikani"),
        "Aucune recommandation disponible" to listOf("No recommendations available","لا توجد توصيات متاحة","Sem recomendações disponíveis","No hay recomendaciones disponibles","Hakuna mapendekezo yanayopatikana"),
        "Détails dans l’offre" to listOf("Details in listing","التفاصيل في الإعلان","Detalhes no anúncio","Detalles en la oferta","Maelezo katika tangazo"),
        "Voir les offres" to listOf("See jobs","عرض الوظائف","Ver vagas","Ver ofertas","Angalia kazi"),
        "Mon CV" to listOf("My CV","سيرتي الذاتية","O meu currículo","Mi currículum","Wasifu wangu wa kazi"),
        "Formations" to listOf("Learning","التدريب","Formação","Formación","Mafunzo"),
        "Communautés" to listOf("Communities","المجتمعات","Comunidades","Comunidades","Jumuiya"),
        "Accueil" to listOf("Home","الرئيسية","Início","Inicio","Mwanzo"),
        "Emplois" to listOf("Jobs","الوظائف","Empregos","Empleos","Kazi"),
        "Candidatures" to listOf("Applications","الطلبات","Candidaturas","Candidaturas","Maombi"),
        "Carrière" to listOf("Career","المسيرة المهنية","Carreira","Carrera","Taaluma"),
        "Je cherche, j’analyse, je prépare et je vous accompagne vers les meilleures opportunités." to listOf("Find opportunities, grow your skills and move forward with confidence.","ابحث عن الفرص وطوّر مهاراتك وتقدّم بثقة.","Encontre oportunidades, desenvolva competências e avance com confiança.","Encuentra oportunidades, desarrolla tus habilidades y avanza con confianza.","Tafuta fursa, kuza ujuzi wako na songa mbele kwa kujiamini.")
    )
    val keys:Set<String> get()=rows.keys
    fun text(key:String,lang:String):String {
        val index=listOf("en","ar","pt","es","sw").indexOf(lang)
        return if(index<0)key else rows[key]?.get(index) ?: key
    }
}
