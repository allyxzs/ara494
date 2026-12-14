// Feeds de exemplo embutidos: a demo roda 100% offline, com datas fixas,
// e produz sempre a mesma saída — inclusive dentro de um clone git.
// Os mesmos textos vivem em exemplo/ para leitura por arquivo.

export const FEED_PRACA = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Jornal da Praça</title>
    <link>https://jornal-da-praca.exemplo/</link>
    <description>Notícias do bairro, impressas toda manhã.</description>
    <item>
      <title>Feira livre volta à praça central no sábado</title>
      <link>https://jornal-da-praca.exemplo/feira-livre?utm_source=newsletter&amp;utm_medium=email</link>
      <guid>praca-2026-12-14-feira</guid>
      <pubDate>Mon, 14 Dec 2026 07:30:00 -0300</pubDate>
      <author>redacao@jornal-da-praca.exemplo (Marina Duarte)</author>
      <category>Cidade</category>
      <category>Cultura</category>
      <description><![CDATA[<p>Depois de dois meses de obra, as <b>barracas</b> voltam ao calçadão com 38 feirantes confirmados.</p>]]></description>
    </item>
    <item>
      <title>Biblioteca do bairro abre sala de leitura até às 21h</title>
      <link>https://jornal-da-praca.exemplo/biblioteca-sala-leitura</link>
      <guid>praca-2026-12-13-biblioteca</guid>
      <pubDate>Sun, 13 Dec 2026 18:05:00 -0300</pubDate>
      <author>redacao@jornal-da-praca.exemplo (Marina Duarte)</author>
      <category>Cultura</category>
      <category>Educação</category>
      <description>A sala nova tem 24 lugares, luz de leitura em cada mesa e empréstimo de sombrinhas na portaria.</description>
    </item>
    <item>
      <title>Ônibus da linha circular ganha horário de domingo</title>
      <link>https://jornal-da-praca.exemplo/onibus-circular?fbclid=abc123</link>
      <guid>praca-2026-12-13-onibus</guid>
      <pubDate>Sun, 13 Dec 2026 09:40:00 -0300</pubDate>
      <category>Cidade</category>
      <category>Transporte</category>
      <description>O circular passa a rodar das 7h às 19h aos domingos, a cada quarenta minutos.</description>
    </item>
    <item>
      <title>Mutirão planta quarenta mudas na margem do rio</title>
      <link>https://jornal-da-praca.exemplo/mutirao-mudas</link>
      <guid>praca-2026-12-12-mutirao</guid>
      <pubDate>Sat, 12 Dec 2026 16:20:00 -0300</pubDate>
      <category>Cidade</category>
      <category>Meio ambiente</category>
      <description>Moradores e alunos da escola municipal plantaram ipês e pitangueiras ao longo da trilha.</description>
    </item>
    <item>
      <title>Feira livre volta à praça central no sábado</title>
      <link>https://jornal-da-praca.exemplo/feira-livre?utm_source=newsletter&amp;utm_medium=email</link>
      <guid>praca-2026-12-14-feira</guid>
      <pubDate>Mon, 14 Dec 2026 07:30:00 -0300</pubDate>
      <category>Cidade</category>
      <category>Cultura</category>
      <description>Item repetido de propósito: a banca mostra uma vez só.</description>
    </item>
  </channel>
</rss>
`;

export const FEED_CIRCUITO = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Circuito Aberto</title>
  <subtitle>Tecnologia que cabe na sua máquina.</subtitle>
  <link rel="alternate" href="https://circuito-aberto.exemplo/"/>
  <link rel="self" href="https://circuito-aberto.exemplo/feed.atom"/>
  <updated>2026-12-14T09:00:00-03:00</updated>
  <entry>
    <title>Teclado mecânico de código aberto chega à segunda edição</title>
    <link rel="alternate" href="https://circuito-aberto.exemplo/teclado-segunda-edicao"/>
    <id>urn:circuito:2026-12-14-teclado</id>
    <published>2026-12-14T09:00:00-03:00</published>
    <updated>2026-12-14T09:20:00-03:00</updated>
    <author><name>Tomás Ribeiro</name></author>
    <category term="Tecnologia"/>
    <category term="Hardware"/>
    <summary>O projeto publica esquemas, firmware e a lista de peças para montar em casa.</summary>
  </entry>
  <entry>
    <title>Guia prático: cópias de segurança sem sair de casa</title>
    <link rel="alternate" href="https://circuito-aberto.exemplo/copias-de-seguranca?utm_campaign=semana"/>
    <id>urn:circuito:2026-12-12-copias</id>
    <published>2026-12-12T11:15:00-03:00</published>
    <author><name>Tomás Ribeiro</name></author>
    <category term="Tecnologia"/>
    <category term="Privacidade"/>
    <summary>Um disco externo, uma rotina semanal e um teste de restauração por mês.</summary>
  </entry>
  <entry>
    <title>Comunidade traduz manual de editor de texto</title>
    <link rel="alternate" href="https://circuito-aberto.exemplo/manual-traduzido"/>
    <id>urn:circuito:2026-12-11-manual</id>
    <published>2026-12-11T14:45:00-03:00</published>
    <author><name>Lia Fontoura</name></author>
    <category term="Tecnologia"/>
    <category term="Cultura"/>
    <summary>Foram 214 páginas revisadas por voluntários de três países.</summary>
  </entry>
</feed>
`;

export const FEED_CIENCIAS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Caderno de Ciências</title>
    <link>https://caderno-de-ciencias.exemplo/</link>
    <description>Ciência feita perto de casa.</description>
    <item>
      <title>Telescópio do observatório registra chuva de meteoros</title>
      <link>https://caderno-de-ciencias.exemplo/chuva-de-meteoros</link>
      <guid>ciencias-2026-12-13-meteoros</guid>
      <pubDate>Sun, 13 Dec 2026 23:10:00 -0300</pubDate>
      <category>Ciência</category>
      <category>Astronomia</category>
      <description>Foram 61 meteoros contados em duas horas de céu limpo.</description>
    </item>
    <item>
      <title>Horta escolar mede chuva com garrafa PET</title>
      <link>https://caderno-de-ciencias.exemplo/horta-pluviometro</link>
      <guid>ciencias-2026-12-12-horta</guid>
      <pubDate>Sat, 12 Dec 2026 08:00:00 -0300</pubDate>
      <category>Ciência</category>
      <category>Educação</category>
      <description>Os alunos anotam a lâmina de água toda manhã e comparam com a estação oficial.</description>
    </item>
    <item>
      <title>Mapa de nascentes do município ganha versão impressa</title>
      <link>https://caderno-de-ciencias.exemplo/mapa-de-nascentes</link>
      <guid>ciencias-2026-12-10-nascentes</guid>
      <pubDate>Thu, 10 Dec 2026 10:30:00 -0300</pubDate>
      <category>Ciência</category>
      <category>Meio ambiente</category>
      <description>O mapa marca 27 nascentes e fica exposto na biblioteca e na feira.</description>
    </item>
  </channel>
</rss>
`;

export const FEEDS_EXEMPLO: { nome: string; xml: string }[] = [
  { nome: "jornal-da-praca.xml", xml: FEED_PRACA },
  { nome: "circuito-aberto.atom", xml: FEED_CIRCUITO },
  { nome: "caderno-de-ciencias.xml", xml: FEED_CIENCIAS },
];
