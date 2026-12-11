package com.branchcraft.config;

import com.branchcraft.entity.NodeType;
import com.branchcraft.entity.PlaySession;
import com.branchcraft.entity.SessionStatus;
import com.branchcraft.entity.Story;
import com.branchcraft.entity.StoryEdge;
import com.branchcraft.entity.StoryNode;
import com.branchcraft.model.rule.ConditionOperator;
import com.branchcraft.model.rule.EffectOperation;
import com.branchcraft.model.rule.RuleCondition;
import com.branchcraft.model.rule.RuleEffect;
import com.branchcraft.repository.PlaySessionRepository;
import com.branchcraft.repository.StoryEdgeRepository;
import com.branchcraft.repository.StoryNodeRepository;
import com.branchcraft.repository.StoryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class StoryDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(StoryDataSeeder.class);

    private final StoryRepository storyRepository;
    private final StoryNodeRepository storyNodeRepository;
    private final StoryEdgeRepository storyEdgeRepository;
    private final PlaySessionRepository playSessionRepository;

    public StoryDataSeeder(
            StoryRepository storyRepository,
            StoryNodeRepository storyNodeRepository,
            StoryEdgeRepository storyEdgeRepository,
            PlaySessionRepository playSessionRepository
    ) {
        this.storyRepository = storyRepository;
        this.storyNodeRepository = storyNodeRepository;
        this.storyEdgeRepository = storyEdgeRepository;
        this.playSessionRepository = playSessionRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (storyRepository.count() > 0) {
            log.info("Veritabanında mevcut hikaye bulundu, Seed Data atlanıyor.");
            return;
        }

        log.info("Örnek Mini RPG hikayesi yükleniyor: Kuzgun Kalesi'nin Külleri...");

        Story story = new Story();
        story.setTitle("Kuzgun Kalesi'nin Külleri");
        story.setDescription(
                "Sislerin yuttuğu terk edilmiş Kuzgun Kalesi'nde kadim bir lanet uyanıyor. " +
                "Kaynaklarını yönet, gizli geçitleri keşfet ve kalenin kaderini belirle."
        );
        Map<String, Integer> initialStats = new LinkedHashMap<>();
        initialStats.put("hp", 100);
        initialStats.put("maxHp", 100);
        initialStats.put("gold", 15);
        story.setInitialStats(initialStats);
        story.setInitialInventory(List.of("mesale"));
        story = storyRepository.save(story);

        // --- SAHNELER (9 ADET: 1 START, 5 NORMAL, 3 ENDING) ---
        StoryNode n1Gate = createNode(
                story, NodeType.START,
                "Kuzgun Kalesi Girişi",
                "Gece yarısı fırtınası altında Kuzgun Kalesi'nin çatlak taş kemerinin önündesin. " +
                "Elindeki meşale rüzgarda titriyor. Sol tarafta yarı yıkık bir muhafız kulübesi, " +
                "karşıda solgun bir fenerin yandığı iç avlu, ayaklarının dibinde ise demirleri kırılmış karanlık bir su mazgalı var.",
                60, 280
        );

        StoryNode n2Guardhouse = createNode(
                story, NodeType.NORMAL,
                "Terk Edilmiş Muhafız Kulübesi",
                "Tozlu silah rafları ve devrilmiş bir nöbet masasıyla karşılaşıyorsun. " +
                "Çürümüş ahşap çekmecenin içinde soğuk demirden bir anahtar ve küçük bir deri kese parlıyor.",
                460, 40
        );

        StoryNode n3Courtyard = createNode(
                story, NodeType.NORMAL,
                "İç Avlu ve Seyyar Simyacı",
                "Avlunun ortasındaki kurumuş çeşmenin yanında pelerinli yaşlı bir simyacı tezgah açmış. " +
                "\"Taht odasına ineceksen gölgeler canını emmeden önce korunmaya ihtiyacın olacak yabancı,\" diye fısıldıyor.",
                460, 280
        );

        StoryNode n4Sewer = createNode(
                story, NodeType.NORMAL,
                "Zehirli Yeraltı Dehlizi",
                "Meşalenin ışığında yeşilimsi zehirli sporlarla kaplı dar bir dehlizde ilerliyorsun. " +
                "Ciğerlerin yanıyor ama köşede kraliyet mührü taşıyan eski bir ferman ve taş bir lahit gözüne çarpıyor.",
                460, 520
        );

        StoryNode n5VaultDoor = createNode(
                story, NodeType.NORMAL,
                "Mühürlü Mahzen Kapısı",
                "Merdivenlerin sonunda devasa, altın kakmalı çift kanatlı mahzen kapısına ulaşıyorsun. " +
                "Ana kilit büyüyle mühürlenmiş; fakat yan duvarda küçük, paslı bir servis kilidi görünüyor.",
                880, 280
        );

        StoryNode n6ThroneRoom = createNode(
                story, NodeType.NORMAL,
                "Gölge Kralın Taht Odası",
                "Salonun ortasındaki obsidyen tahtta Gölge Kral'ın zırhı kendi kendine nefes alıyor. " +
                "Karanlık taç kor gibi parlıyor; tahtın arkasında ise çatlak duvarlardan şafak rüzgarı sızan gizli bir hazine geçidi var.",
                1280, 200
        );

        StoryNode e1Dawn = createNode(
                story, NodeType.ENDING,
                "SON 1: Şafak Muhafızı",
                "Gümüş tılsımın saf ışığı ve kadim fermanın sözleri taht odasında yankılanıyor! " +
                "Gölge zırh küle dönüşüp dağılırken Kuzgun Kalesi'nin üzerindeki yüzyıllık sis perdesi yırtılıyor. " +
                "Diyar seni kaleyi arındıran efsanevi Şafak Muhafızı olarak anacak.",
                1700, 30
        );

        StoryNode e2DarkLord = createNode(
                story, NodeType.ENDING,
                "SON 2: Gölge Tahtın Yeni Efendisi",
                "Obsidyen tacı başına yerleştirdiğin anda yaraların karanlık bir ateşle kapanıyor. " +
                "Kalenin tüm gölgeleri önünde diz çöküyor. Laneti yok etmek için girdiğin kaleden, onun yeni ölümsüz hükümdarı olarak çıkıyorsun.",
                1700, 260
        );

        StoryNode e3Mercenary = createNode(
                story, NodeType.ENDING,
                "SON 3: Dumanlı Ufukta Zengin Bir Yabancı",
                "Kahramanlık şarkıları karın doyurmaz. Ceplerini altınla doldurup taş koridorlardan sağ salim sıyrılıyorsun. " +
                "Arkanı döndüğünde Kuzgun Kalesi hala sisler içinde; ama senin önünde sıcak bir han ve dolu bir kese var.",
                1700, 490
        );

        storyNodeRepository.saveAll(List.of(
                n1Gate, n2Guardhouse, n3Courtyard, n4Sewer, n5VaultDoor, n6ThroneRoom, e1Dawn, e2DarkLord, e3Mercenary
        ));

        // --- SEÇİMLER / KENARLAR (EDGES) ---
        List<StoryEdge> edges = List.of(
                // Sahne 1: Giriş
                createEdge(story, n1Gate, n2Guardhouse, 0,
                        "Muhafız kulübesini incele",
                        List.of(),
                        List.of()
                ),
                createEdge(story, n1Gate, n3Courtyard, 1,
                        "Doğrudan iç avluya ilerle",
                        List.of(),
                        List.of()
                ),
                createEdge(story, n1Gate, n4Sewer, 2,
                        "Meşaleyle kırık mazgaldan yeraltı dehlizine in (-25 Can)",
                        List.of(RuleCondition.item("mesale", ConditionOperator.HAS_ITEM)),
                        List.of(RuleEffect.stat("hp", EffectOperation.SUBTRACT, 25))
                ),

                // Sahne 2: Muhafız Kulübesi
                createEdge(story, n2Guardhouse, n3Courtyard, 0,
                        "Paslı anahtarı ve 10 altını alıp avluya çık",
                        List.of(RuleCondition.item("pasli_anahtar", ConditionOperator.LACKS_ITEM)),
                        List.of(
                                RuleEffect.item("pasli_anahtar", EffectOperation.ADD_ITEM),
                                RuleEffect.stat("gold", EffectOperation.ADD, 10)
                        )
                ),
                createEdge(story, n2Guardhouse, n3Courtyard, 1,
                        "Kulübeden iç avluya dön",
                        List.of(RuleCondition.item("pasli_anahtar", ConditionOperator.HAS_ITEM)),
                        List.of()
                ),

                // Sahne 3: İç Avlu ve Simyacı
                createEdge(story, n3Courtyard, n5VaultDoor, 0,
                        "Simyacıdan Gümüş Tılsım ve iksir al, sonra mahzene in (20 Altın, +15 Can)",
                        List.of(
                                RuleCondition.stat("gold", ConditionOperator.GTE, 20),
                                RuleCondition.item("gumus_tilsim", ConditionOperator.LACKS_ITEM)
                        ),
                        List.of(
                                RuleEffect.stat("gold", EffectOperation.SUBTRACT, 20),
                                RuleEffect.item("gumus_tilsim", EffectOperation.ADD_ITEM),
                                RuleEffect.stat("hp", EffectOperation.ADD, 15)
                        )
                ),
                createEdge(story, n3Courtyard, n2Guardhouse, 1,
                        "Önce yan taraftaki muhafız kulübesini kontrol et",
                        List.of(RuleCondition.item("pasli_anahtar", ConditionOperator.LACKS_ITEM)),
                        List.of()
                ),
                createEdge(story, n3Courtyard, n5VaultDoor, 2,
                        "Simyacıyı geçip doğrudan mahzen merdivenlerine yönel",
                        List.of(),
                        List.of()
                ),

                // Sahne 4: Zehirli Yeraltı Dehlizi
                createEdge(story, n4Sewer, n5VaultDoor, 0,
                        "Zehirli dumanı yarıp Kadim Fermanı ve 15 altını kap, mahzene çık (-20 Can)",
                        List.of(),
                        List.of(
                                RuleEffect.stat("hp", EffectOperation.SUBTRACT, 20),
                                RuleEffect.item("kadim_ferman", EffectOperation.ADD_ITEM),
                                RuleEffect.stat("gold", EffectOperation.ADD, 15)
                        )
                ),
                createEdge(story, n4Sewer, n3Courtyard, 1,
                        "Fermanı alıp taş merdivenlerden iç avluya tırman (-15 Can, +10 Altın)",
                        List.of(),
                        List.of(
                                RuleEffect.stat("hp", EffectOperation.SUBTRACT, 15),
                                RuleEffect.item("kadim_ferman", EffectOperation.ADD_ITEM),
                                RuleEffect.stat("gold", EffectOperation.ADD, 10)
                        )
                ),
                createEdge(story, n4Sewer, n5VaultDoor, 2,
                        "Tuzaklı taş lahiti çıplak elle zorla aç! (-80 Can, +50 Altın)",
                        List.of(),
                        List.of(
                                RuleEffect.stat("hp", EffectOperation.SUBTRACT, 80),
                                RuleEffect.stat("gold", EffectOperation.ADD, 50)
                        )
                ),

                // Sahne 5: Mühürlü Mahzen Kapısı
                createEdge(story, n5VaultDoor, n6ThroneRoom, 0,
                        "Paslı anahtarla yan servis kapısını sessizce aç",
                        List.of(RuleCondition.item("pasli_anahtar", ConditionOperator.HAS_ITEM)),
                        List.of()
                ),
                createEdge(story, n5VaultDoor, n6ThroneRoom, 1,
                        "Anahtar olmadan kapıyı omuzlayıp kırarak içeri dal (-45 Can)",
                        List.of(RuleCondition.item("pasli_anahtar", ConditionOperator.LACKS_ITEM)),
                        List.of(RuleEffect.stat("hp", EffectOperation.SUBTRACT, 45))
                ),
                createEdge(story, n5VaultDoor, e3Mercenary, 2,
                        "Kapıdaki altın kakmaları hançerinle söküp kaleden sıvış (+25 Altın)",
                        List.of(),
                        List.of(RuleEffect.stat("gold", EffectOperation.ADD, 25))
                ),

                // Sahne 6: Gölge Kralın Taht Odası
                createEdge(story, n6ThroneRoom, e1Dawn, 0,
                        "Gümüş Tılsım ve Kadim Ferman ile laneti sonsuza dek mühürle",
                        List.of(
                                RuleCondition.item("gumus_tilsim", ConditionOperator.HAS_ITEM),
                                RuleCondition.item("kadim_ferman", ConditionOperator.HAS_ITEM)
                        ),
                        List.of()
                ),
                createEdge(story, n6ThroneRoom, e1Dawn, 1,
                        "Gümüş Tılsımın ışığıyla Gölge Kral'a meydan oku (Can >= 65 gerekir)",
                        List.of(
                                RuleCondition.item("gumus_tilsim", ConditionOperator.HAS_ITEM),
                                RuleCondition.stat("hp", ConditionOperator.GTE, 65)
                        ),
                        List.of(RuleEffect.stat("hp", EffectOperation.SUBTRACT, 30))
                ),
                createEdge(story, n6ThroneRoom, e2DarkLord, 2,
                        "Obsidyen tacı kendi başına tak ve gölgelere hükmet",
                        List.of(),
                        List.of(
                                RuleEffect.stat("hp", EffectOperation.SET, 100),
                                RuleEffect.stat("gold", EffectOperation.ADD, 100)
                        )
                ),
                createEdge(story, n6ThroneRoom, e3Mercenary, 3,
                        "Yaralı halde hazine sandığını yağmalayıp gizli geçitten kaç (Can <= 75)",
                        List.of(RuleCondition.stat("hp", ConditionOperator.LTE, 75)),
                        List.of(RuleEffect.stat("gold", EffectOperation.ADD, 40))
                )
        );

        storyEdgeRepository.saveAll(edges);

        // --- ÖRNEK TAMAMLANMIŞ OTURUMLAR (İlk son istatistik yüzdeleri anlamlı görünsün diye) ---
        seedHistoricalSessions(story, e1Dawn, 2);
        seedHistoricalSessions(story, e2DarkLord, 3);
        seedHistoricalSessions(story, e3Mercenary, 5);

        log.info("Seed Data tamamlandı: '{}' (9 sahne, {} seçim).", story.getTitle(), edges.size());
    }

    private StoryNode createNode(
            Story story,
            NodeType type,
            String title,
            String content,
            double posX,
            double posY
    ) {
        StoryNode node = new StoryNode();
        node.setStory(story);
        node.setNodeType(type);
        node.setTitle(title);
        node.setContent(content);
        node.setPosX(posX);
        node.setPosY(posY);
        return node;
    }

    private StoryEdge createEdge(
            Story story,
            StoryNode source,
            StoryNode target,
            int order,
            String label,
            List<RuleCondition> conditions,
            List<RuleEffect> effects
    ) {
        StoryEdge edge = new StoryEdge();
        edge.setStory(story);
        edge.setSourceNode(source);
        edge.setTargetNode(target);
        edge.setDisplayOrder(order);
        edge.setLabel(label);
        edge.setConditions(conditions);
        edge.setEffects(effects);
        return edge;
    }

    private void seedHistoricalSessions(Story story, StoryNode endingNode, int count) {
        for (int i = 0; i < count; i++) {
            PlaySession session = new PlaySession();
            session.setStory(story);
            session.setCurrentNode(endingNode);
            session.setReachedEndingNode(endingNode);
            session.setStatus(SessionStatus.COMPLETED);
            session.setStats(new LinkedHashMap<>(story.getInitialStats()));
            session.setInventory(List.copyOf(story.getInitialInventory()));
            session.setCompletedAt(Instant.now());
            playSessionRepository.save(session);
        }
    }
}
