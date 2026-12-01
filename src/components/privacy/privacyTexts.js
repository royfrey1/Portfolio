// Textos de la página /privacidad (tarea 42), es/en/pt. Van en el chunk de la página y se suman a i18n al cargarlo
// (igual que demosTexts). La clave del enlace (nav_privacy) está en i18n.js.
//
// BORRADOR (ESTRUCTURA §7): escrito según la auditoría de la tarea 42 (Formspree, Vercel Analytics sin cookies,
// Supabase solo lectura, WhatsApp, correo en Gmail; sin cookies; en localStorage solo el idioma elegido, `selva-lang`;
// eventos de clic anónimos en analytics — tarea 43). Si se suma un servicio (cookies, publicidad, otro analytics,
// chat…), hay que actualizar estos textos y PRIVACY_UPDATED.
//
// `privacy_sections`: [{ id, title, blocks }]. Bloques: { p } párrafo · { list: [{ term, text }] } lista con término
// destacado · { contact: true } correo y WhatsApp de la config · { legal: true } recuadro de la Ley 25.326.
// {{email}} y {{whatsapp}} se interpolan desde src/config/site.js. Los `id` no se traducen (son las anclas).

const LEGAL_ACCESS_ES =
  'El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley N° 25.326.';
const LEGAL_AAIP_ES =
  'La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.';

export default {
  es: {
    privacy_meta_title: 'Políticas y privacidad — Selva Code',
    privacy_meta_description:
      'Qué datos recibe el sitio de Selva Code, para qué se usan, con quién se comparten y cómo ejercer tus derechos de acceso, rectificación y supresión.',
    privacy_title: 'Políticas y privacidad',
    privacy_updated: 'Última actualización: {{date}}',
    privacy_intro:
      'Acá contamos, en palabras simples, qué información recibe este sitio, para qué la usamos, con quién se comparte y cómo podés pedir que se corrija o se borre.',
    privacy_toc: 'En esta página',
    privacy_email_label: 'Correo',
    privacy_whatsapp_label: 'WhatsApp',
    privacy_new_tab: '(se abre en una pestaña nueva)',
    privacy_legal_title: 'Ley 25.326 de Protección de Datos Personales (Argentina)',
    privacy_legal_note: '',
    privacy_legal_access: LEGAL_ACCESS_ES,
    privacy_legal_aaip: LEGAL_AAIP_ES,
    privacy_legal_link: 'Agencia de Acceso a la Información Pública',
    privacy_sections: [
      {
        id: 'responsable',
        title: 'Quién es el responsable',
        blocks: [
          {
            p: 'El responsable de este sitio y de los datos que se reciben a través de él es Selva Code, agencia de diseño y desarrollo web de Roy Frey, con base en Puerto Iguazú, Misiones, Argentina.',
          },
          { p: 'Para cualquier consulta sobre privacidad podés escribirnos por:' },
          { contact: true },
        ],
      },
      {
        id: 'datos',
        title: 'Qué datos se recogen y para qué',
        blocks: [
          { p: 'Podés recorrer el sitio sin registrarte ni dar ningún dato. Solo recibimos información en estos casos:' },
          {
            list: [
              {
                term: 'Formulario de contacto.',
                text: 'Si lo completás, recibimos tu nombre, un correo o un número de WhatsApp (el que elijas), el tipo de proyecto (opcional), tu mensaje y el idioma en el que estabas viendo el sitio. Los usamos solo para responder tu consulta y, si corresponde, preparar un presupuesto. El formulario tiene además un campo oculto anti-spam que las personas no ven ni completan.',
              },
              {
                term: 'Estadísticas de visitas.',
                text: 'Con Vercel Web Analytics vemos, de forma agregada y anónima, qué páginas se visitan, desde qué tipo de dispositivo, navegador y sistema operativo, de qué país aproximado y desde qué sitio se llegó, además de clics anónimos en algunos botones (por ejemplo, escribir por WhatsApp, elegir un plan o visitar un proyecto), sin datos personales. No usa cookies ni identifica a las personas; nos sirve para mejorar el sitio.',
              },
              {
                term: 'WhatsApp y correo.',
                text: 'Si nos escribís por WhatsApp o por correo, recibimos los datos de tu cuenta (nombre y número, o dirección de correo) y el contenido de tus mensajes, con la misma finalidad que el formulario.',
              },
              {
                term: 'Datos técnicos de conexión.',
                text: 'Como en cualquier sitio web, al cargar las páginas tu navegador envía datos técnicos (dirección IP, tipo de navegador, página pedida) a los servidores que entregan el contenido. Esos proveedores los usan para servir el sitio y protegerlo; nosotros no los asociamos a tu identidad.',
              },
            ],
          },
          { p: 'No pedimos datos sensibles ni usamos tus datos para publicidad, perfiles o decisiones automatizadas.' },
        ],
      },
      {
        id: 'terceros',
        title: 'Con quién se comparten',
        blocks: [
          {
            p: 'No vendemos ni cedemos tus datos a terceros con fines comerciales. Para que el sitio funcione usamos estos proveedores, que tratan la información solo para prestar su servicio:',
          },
          {
            list: [
              { term: 'Formspree:', text: 'recibe los mensajes del formulario y nos los reenvía por correo.' },
              { term: 'Google (Gmail):', text: 'aloja nuestro correo de contacto, donde llegan los mensajes del formulario y los que nos envíes por mail.' },
              { term: 'Vercel:', text: 'aloja el sitio y genera las estadísticas de visitas.' },
              {
                term: 'Supabase:',
                text: 'guarda los proyectos, testimonios y demos que se muestran en el sitio, con sus imágenes. Tu navegador solo lee esa información: no se le envía ningún dato tuyo, más allá de los datos técnicos de conexión.',
              },
              { term: 'WhatsApp (Meta):', text: 'solo si elegís escribirnos por ahí; se rige por la política de privacidad de WhatsApp.' },
            ],
          },
          {
            p: 'Algunos de estos proveedores tienen servidores fuera de Argentina (por ejemplo, en Estados Unidos), así que tus datos pueden alojarse en otros países, siempre para los fines descritos.',
          },
          {
            p: 'Los enlaces a sitios de clientes, demos, LinkedIn u otros servicios llevan a páginas que no controlamos y que tienen sus propias políticas de privacidad.',
          },
        ],
      },
      {
        id: 'conservacion',
        title: 'Cuánto tiempo se guardan',
        blocks: [
          {
            p: 'Guardamos los mensajes del formulario, del correo y de WhatsApp el tiempo necesario para responder tu consulta. Si después trabajamos juntos, los conservamos mientras dure la relación comercial y lo que exijan las obligaciones legales o contables.',
          },
          { p: 'Después se eliminan cuando dejan de ser necesarios, o antes si nos lo pedís. Las estadísticas de visitas son agregadas y no permiten identificarte.' },
        ],
      },
      {
        id: 'cookies',
        title: 'Cookies y almacenamiento local',
        blocks: [
          {
            p: 'Este sitio no usa cookies propias ni cookies de seguimiento o publicidad. Las estadísticas de Vercel funcionan sin cookies.',
          },
          {
            p: 'Lo único que guardamos en tu navegador es tu preferencia de idioma: cuando tocás una bandera, el idioma elegido queda en el almacenamiento local (localStorage, con el nombre «selva-lang») para que el sitio abra en ese idioma la próxima vez. No contiene datos personales ni se envía a ningún servidor. Si nunca elegiste uno, el sitio usa el idioma de tu navegador.',
          },
          {
            p: 'Podés borrarla en cualquier momento eliminando los datos de este sitio desde la configuración de tu navegador (por lo general, en Privacidad o Configuración de sitios). Los servicios externos a los que enlazamos, como WhatsApp, pueden usar sus propias cookies cuando los visitás.',
          },
        ],
      },
      {
        id: 'derechos',
        title: 'Tus derechos',
        blocks: [
          {
            p: 'Podés pedir en cualquier momento el acceso, la rectificación, la actualización o la supresión de tus datos escribiéndonos a {{email}}. Respondemos dentro de los plazos de la ley: 10 días corridos para el acceso y 5 días hábiles para rectificar, actualizar o suprimir.',
          },
          { legal: true },
        ],
      },
      {
        id: 'seguridad',
        title: 'Seguridad',
        blocks: [
          {
            p: 'El sitio usa HTTPS, así que la información viaja cifrada entre tu navegador y los servidores. Trabajamos con proveedores que aplican medidas de seguridad estándar y limitamos el acceso a los mensajes recibidos. Aun así, ningún sistema es 100 % infalible.',
          },
        ],
      },
      {
        id: 'menores',
        title: 'Menores de edad',
        blocks: [
          {
            p: 'Este sitio está dirigido a negocios y profesionales. No recopilamos a sabiendas datos de menores de edad; si creés que un menor nos envió sus datos, escribinos y los borramos.',
          },
        ],
      },
      {
        id: 'contenidos',
        title: 'Uso del sitio y contenidos',
        blocks: [
          {
            p: 'Los diseños, textos, imágenes y demos publicados en este sitio son de Selva Code y se muestran como referencia de trabajo; no pueden copiarse ni reutilizarse sin autorización.',
          },
          { p: 'Los logos, nombres y marcas de clientes pertenecen a sus respectivos dueños y se muestran como trabajos realizados.' },
        ],
      },
      {
        id: 'cambios',
        title: 'Cambios en esta política',
        blocks: [
          {
            p: 'Si cambiamos esta política (por ejemplo, porque sumamos un servicio nuevo), lo vamos a publicar en esta página con la nueva fecha de actualización.',
          },
        ],
      },
    ],
  },

  en: {
    privacy_meta_title: 'Privacy policy — Selva Code',
    privacy_meta_description:
      'What data the Selva Code website receives, what it is used for, who it is shared with and how to exercise your rights of access, correction and deletion.',
    privacy_title: 'Privacy policy',
    privacy_updated: 'Last updated: {{date}}',
    privacy_intro:
      'Here we explain, in plain words, what information this website receives, what we use it for, who it is shared with and how you can ask us to correct or delete it.',
    privacy_toc: 'On this page',
    privacy_email_label: 'Email',
    privacy_whatsapp_label: 'WhatsApp',
    privacy_new_tab: '(opens in a new tab)',
    privacy_legal_title: 'Personal Data Protection Law No. 25,326 (Argentina)',
    privacy_legal_note: 'Translation of the notice required by Argentine law. The official text is the Spanish version.',
    privacy_legal_access:
      'The data subject has the right to access their personal data free of charge at intervals of no less than six months, unless a legitimate interest is shown, as established in Article 14, paragraph 3 of Law No. 25,326.',
    privacy_legal_aaip:
      'The AGENCY FOR ACCESS TO PUBLIC INFORMATION, as the Supervisory Authority of Law No. 25,326, has the power to handle complaints and claims filed by anyone whose rights are affected by non-compliance with the regulations in force on personal data protection.',
    privacy_legal_link: 'Agency for Access to Public Information (AAIP)',
    privacy_sections: [
      {
        id: 'responsable',
        title: 'Who is responsible',
        blocks: [
          {
            p: 'The party responsible for this website and for the data received through it is Selva Code, Roy Frey’s web design and development agency, based in Puerto Iguazú, Misiones, Argentina.',
          },
          { p: 'For any privacy question, you can reach us by:' },
          { contact: true },
        ],
      },
      {
        id: 'datos',
        title: 'What data we collect and why',
        blocks: [
          { p: 'You can browse the site without signing up or giving us any data. We only receive information in these cases:' },
          {
            list: [
              {
                term: 'Contact form.',
                text: 'If you fill it in, we receive your name, an email address or WhatsApp number (whichever you choose), the type of project (optional), your message and the language you were viewing the site in. We use them only to answer your inquiry and, if relevant, prepare a quote. The form also has a hidden anti-spam field that people don’t see or fill in.',
              },
              {
                term: 'Visit statistics.',
                text: 'With Vercel Web Analytics we see, in aggregate and anonymously, which pages are visited, from what type of device, browser and operating system, from which approximate country and from which site people arrived, plus anonymous clicks on some buttons (for example, writing on WhatsApp, choosing a plan or visiting a project), with no personal data. It doesn’t use cookies or identify individuals; it helps us improve the site.',
              },
              {
                term: 'WhatsApp and email.',
                text: 'If you write to us on WhatsApp or by email, we receive your account details (name and number, or email address) and the content of your messages, for the same purpose as the form.',
              },
              {
                term: 'Technical connection data.',
                text: 'As with any website, when pages load your browser sends technical data (IP address, browser type, requested page) to the servers that deliver the content. Those providers use it to serve and protect the site; we don’t link it to your identity.',
              },
            ],
          },
          { p: 'We don’t ask for sensitive data, and we don’t use your data for advertising, profiling or automated decisions.' },
        ],
      },
      {
        id: 'terceros',
        title: 'Who we share it with',
        blocks: [
          {
            p: 'We don’t sell or transfer your data to third parties for commercial purposes. To run the site we use these providers, which process information only to deliver their service:',
          },
          {
            list: [
              { term: 'Formspree:', text: 'receives the form messages and forwards them to us by email.' },
              { term: 'Google (Gmail):', text: 'hosts our contact email, where form messages and the emails you send us arrive.' },
              { term: 'Vercel:', text: 'hosts the site and produces the visit statistics.' },
              {
                term: 'Supabase:',
                text: 'stores the projects, testimonials and demos shown on the site, with their images. Your browser only reads that information: none of your data is sent to it beyond the technical connection data.',
              },
              { term: 'WhatsApp (Meta):', text: 'only if you choose to write to us there; WhatsApp’s privacy policy applies.' },
            ],
          },
          {
            p: 'Some of these providers have servers outside Argentina (for example, in the United States), so your data may be stored in other countries, always for the purposes described.',
          },
          {
            p: 'Links to client websites, demos, LinkedIn or other services take you to pages we don’t control, which have their own privacy policies.',
          },
        ],
      },
      {
        id: 'conservacion',
        title: 'How long we keep it',
        blocks: [
          {
            p: 'We keep messages from the form, email and WhatsApp for as long as needed to answer your inquiry. If we then work together, we keep them for as long as the business relationship lasts and as required by legal or accounting obligations.',
          },
          { p: 'After that they are deleted once they are no longer needed, or sooner if you ask us. Visit statistics are aggregated and can’t identify you.' },
        ],
      },
      {
        id: 'cookies',
        title: 'Cookies and local storage',
        blocks: [
          {
            p: 'This site doesn’t use its own cookies or any tracking or advertising cookies. Vercel’s statistics work without cookies.',
          },
          {
            p: 'The only thing we store in your browser is your language preference: when you tap a flag, the chosen language is saved in local storage (localStorage, under the name “selva-lang”) so the site opens in that language next time. It contains no personal data and is never sent to any server. If you’ve never chosen one, the site uses your browser’s language.',
          },
          {
            p: 'You can delete it at any time by clearing this site’s data in your browser settings (usually under Privacy or Site settings). External services we link to, such as WhatsApp, may use their own cookies when you visit them.',
          },
        ],
      },
      {
        id: 'derechos',
        title: 'Your rights',
        blocks: [
          {
            p: 'You can ask at any time to access, correct, update or delete your data by writing to {{email}}. We reply within the time limits set by law: 10 calendar days for access and 5 business days to correct, update or delete.',
          },
          { legal: true },
        ],
      },
      {
        id: 'seguridad',
        title: 'Security',
        blocks: [
          {
            p: 'The site uses HTTPS, so information travels encrypted between your browser and the servers. We work with providers that apply standard security measures, and we limit access to the messages we receive. Even so, no system is 100% foolproof.',
          },
        ],
      },
      {
        id: 'menores',
        title: 'Minors',
        blocks: [
          {
            p: 'This site is aimed at businesses and professionals. We don’t knowingly collect data from minors; if you believe a minor has sent us their data, write to us and we’ll delete it.',
          },
        ],
      },
      {
        id: 'contenidos',
        title: 'Use of the site and its content',
        blocks: [
          {
            p: 'The designs, texts, images and demos published on this site belong to Selva Code and are shown as work samples; they may not be copied or reused without permission.',
          },
          { p: 'Client logos, names and trademarks belong to their respective owners and are shown as completed work.' },
        ],
      },
      {
        id: 'cambios',
        title: 'Changes to this policy',
        blocks: [
          {
            p: 'If we change this policy (for example, because we add a new service), we’ll publish it on this page with the new update date.',
          },
        ],
      },
    ],
  },

  pt: {
    privacy_meta_title: 'Políticas e privacidade — Selva Code',
    privacy_meta_description:
      'Quais dados o site da Selva Code recebe, para que são usados, com quem são compartilhados e como exercer seus direitos de acesso, retificação e exclusão.',
    privacy_title: 'Políticas e privacidade',
    privacy_updated: 'Última atualização: {{date}}',
    privacy_intro:
      'Aqui contamos, em palavras simples, quais informações este site recebe, para que as usamos, com quem são compartilhadas e como você pode pedir que sejam corrigidas ou apagadas.',
    privacy_toc: 'Nesta página',
    privacy_email_label: 'E-mail',
    privacy_whatsapp_label: 'WhatsApp',
    privacy_new_tab: '(abre em uma nova aba)',
    privacy_legal_title: 'Lei 25.326 de Proteção de Dados Pessoais (Argentina)',
    privacy_legal_note: 'Tradução do aviso exigido pela lei argentina. O texto oficial é a versão em espanhol.',
    privacy_legal_access:
      'O titular dos dados pessoais tem a faculdade de exercer o direito de acesso a eles de forma gratuita, em intervalos não inferiores a seis meses, salvo se for comprovado um interesse legítimo para tanto, conforme o estabelecido no artigo 14, inciso 3 da Lei N° 25.326.',
    privacy_legal_aaip:
      'A AGÊNCIA DE ACESSO À INFORMAÇÃO PÚBLICA, na qualidade de Órgão de Controle da Lei N° 25.326, tem a atribuição de atender às denúncias e reclamações apresentadas por quem tiver seus direitos afetados pelo descumprimento das normas vigentes em matéria de proteção de dados pessoais.',
    privacy_legal_link: 'Agência de Acesso à Informação Pública (AAIP)',
    privacy_sections: [
      {
        id: 'responsable',
        title: 'Quem é o responsável',
        blocks: [
          {
            p: 'O responsável por este site e pelos dados recebidos por meio dele é a Selva Code, agência de design e desenvolvimento web de Roy Frey, com sede em Puerto Iguazú, Misiones, Argentina.',
          },
          { p: 'Para qualquer dúvida sobre privacidade, você pode nos escrever por:' },
          { contact: true },
        ],
      },
      {
        id: 'datos',
        title: 'Quais dados coletamos e para quê',
        blocks: [
          { p: 'Você pode navegar pelo site sem se cadastrar nem informar nenhum dado. Só recebemos informações nestes casos:' },
          {
            list: [
              {
                term: 'Formulário de contato.',
                text: 'Se você o preencher, recebemos seu nome, um e-mail ou número de WhatsApp (o que você escolher), o tipo de projeto (opcional), sua mensagem e o idioma em que você estava vendo o site. Usamos esses dados só para responder sua consulta e, se for o caso, preparar um orçamento. O formulário também tem um campo oculto anti-spam que as pessoas não veem nem preenchem.',
              },
              {
                term: 'Estatísticas de visitas.',
                text: 'Com o Vercel Web Analytics vemos, de forma agregada e anônima, quais páginas são visitadas, de que tipo de dispositivo, navegador e sistema operacional, de qual país aproximado e de qual site a pessoa chegou, além de cliques anônimos em alguns botões (por exemplo, escrever pelo WhatsApp, escolher um plano ou visitar um projeto), sem dados pessoais. Não usa cookies nem identifica as pessoas; serve para melhorar o site.',
              },
              {
                term: 'WhatsApp e e-mail.',
                text: 'Se você nos escrever pelo WhatsApp ou por e-mail, recebemos os dados da sua conta (nome e número, ou endereço de e-mail) e o conteúdo das suas mensagens, com a mesma finalidade do formulário.',
              },
              {
                term: 'Dados técnicos de conexão.',
                text: 'Como em qualquer site, ao carregar as páginas seu navegador envia dados técnicos (endereço IP, tipo de navegador, página solicitada) aos servidores que entregam o conteúdo. Esses provedores os usam para servir e proteger o site; nós não os associamos à sua identidade.',
              },
            ],
          },
          { p: 'Não pedimos dados sensíveis nem usamos seus dados para publicidade, perfis ou decisões automatizadas.' },
        ],
      },
      {
        id: 'terceros',
        title: 'Com quem são compartilhados',
        blocks: [
          {
            p: 'Não vendemos nem cedemos seus dados a terceiros com fins comerciais. Para o site funcionar usamos estes provedores, que tratam as informações apenas para prestar o seu serviço:',
          },
          {
            list: [
              { term: 'Formspree:', text: 'recebe as mensagens do formulário e as encaminha para nós por e-mail.' },
              { term: 'Google (Gmail):', text: 'hospeda nosso e-mail de contato, onde chegam as mensagens do formulário e as que você nos enviar por e-mail.' },
              { term: 'Vercel:', text: 'hospeda o site e gera as estatísticas de visitas.' },
              {
                term: 'Supabase:',
                text: 'guarda os projetos, depoimentos e demos exibidos no site, com suas imagens. Seu navegador só lê essas informações: nenhum dado seu é enviado a ele, além dos dados técnicos de conexão.',
              },
              { term: 'WhatsApp (Meta):', text: 'só se você escolher nos escrever por lá; vale a política de privacidade do WhatsApp.' },
            ],
          },
          {
            p: 'Alguns desses provedores têm servidores fora da Argentina (por exemplo, nos Estados Unidos), então seus dados podem ficar armazenados em outros países, sempre para as finalidades descritas.',
          },
          {
            p: 'Os links para sites de clientes, demos, LinkedIn ou outros serviços levam a páginas que não controlamos e que têm suas próprias políticas de privacidade.',
          },
        ],
      },
      {
        id: 'conservacion',
        title: 'Por quanto tempo são guardados',
        blocks: [
          {
            p: 'Guardamos as mensagens do formulário, do e-mail e do WhatsApp pelo tempo necessário para responder sua consulta. Se depois trabalharmos juntos, as conservamos enquanto durar a relação comercial e pelo que exigirem as obrigações legais ou contábeis.',
          },
          { p: 'Depois, são apagadas quando deixam de ser necessárias, ou antes, se você pedir. As estatísticas de visitas são agregadas e não permitem identificar você.' },
        ],
      },
      {
        id: 'cookies',
        title: 'Cookies e armazenamento local',
        blocks: [
          {
            p: 'Este site não usa cookies próprios nem cookies de rastreamento ou publicidade. As estatísticas da Vercel funcionam sem cookies.',
          },
          {
            p: 'A única coisa que guardamos no seu navegador é a sua preferência de idioma: quando você toca em uma bandeira, o idioma escolhido fica salvo no armazenamento local (localStorage, com o nome «selva-lang») para que o site abra nesse idioma da próxima vez. Não contém dados pessoais nem é enviado a nenhum servidor. Se você nunca escolheu um, o site usa o idioma do seu navegador.',
          },
          {
            p: 'Você pode apagá-la a qualquer momento eliminando os dados deste site nas configurações do seu navegador (geralmente em Privacidade ou Configurações de sites). Os serviços externos para os quais enviamos links, como o WhatsApp, podem usar seus próprios cookies quando você os visita.',
          },
        ],
      },
      {
        id: 'derechos',
        title: 'Seus direitos',
        blocks: [
          {
            p: 'Você pode pedir a qualquer momento o acesso, a retificação, a atualização ou a exclusão dos seus dados escrevendo para {{email}}. Respondemos dentro dos prazos da lei: 10 dias corridos para o acesso e 5 dias úteis para retificar, atualizar ou excluir.',
          },
          { legal: true },
        ],
      },
      {
        id: 'seguridad',
        title: 'Segurança',
        blocks: [
          {
            p: 'O site usa HTTPS, então as informações trafegam criptografadas entre seu navegador e os servidores. Trabalhamos com provedores que aplicam medidas de segurança padrão e limitamos o acesso às mensagens recebidas. Ainda assim, nenhum sistema é 100% infalível.',
          },
        ],
      },
      {
        id: 'menores',
        title: 'Menores de idade',
        blocks: [
          {
            p: 'Este site é voltado a empresas e profissionais. Não coletamos intencionalmente dados de menores de idade; se você acredita que um menor nos enviou seus dados, escreva para nós e os apagaremos.',
          },
        ],
      },
      {
        id: 'contenidos',
        title: 'Uso do site e conteúdos',
        blocks: [
          {
            p: 'Os designs, textos, imagens e demos publicados neste site pertencem à Selva Code e são exibidos como referência de trabalho; não podem ser copiados nem reutilizados sem autorização.',
          },
          { p: 'Os logos, nomes e marcas de clientes pertencem aos seus respectivos donos e são exibidos como trabalhos realizados.' },
        ],
      },
      {
        id: 'cambios',
        title: 'Mudanças nesta política',
        blocks: [
          {
            p: 'Se mudarmos esta política (por exemplo, porque adicionamos um serviço novo), vamos publicar a mudança nesta página com a nova data de atualização.',
          },
        ],
      },
    ],
  },
};
