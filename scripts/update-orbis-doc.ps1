$ErrorActionPreference = 'Stop'

$docDir = Join-Path $PSScriptRoot '..\.tmp_docx'
$documentPath = Join-Path $docDir 'word\document.xml'
$relsPath = Join-Path $docDir 'word\_rels\document.xml.rels'

[xml]$document = Get-Content $documentPath
$docNs = New-Object System.Xml.XmlNamespaceManager($document.NameTable)
$docNs.AddNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main')
$docNs.AddNamespace('xml', 'http://www.w3.org/XML/1998/namespace')

$textReplacements = @{
  3 = 'ORBIS - REDE SOCIAL DE VIAGENS'
  5 = '2026'
  7 = 'ORBIS - REDE SOCIAL DE VIAGENS'
  10 = 'O Orbis e uma aplicacao web voltada ao compartilhamento de experiencias de viagem. A plataforma permite que usuarios publiquem reviews de lugares reais, descubram destinos cadastrados por outras pessoas e organizem um diario publico com avaliacoes, imagens e referencias geograficas.'
  11 = 'Na versao atual do projeto, a interface foi construida em React, a autenticacao e a persistencia principal utilizam Firebase, e o envio de imagens ocorre via Cloudinary. O diretorio server/ permanece no repositorio como legado da arquitetura anterior em Express e MySQL.'
  14 = 'Desenvolver uma rede social de viagens que permita publicar, explorar e gerenciar reviews de destinos com foco em usabilidade, autenticidade e reutilizacao de dados de locais.'
  16 = 'Permitir cadastro e autenticacao de usuarios por e-mail e senha;'
  17 = 'Disponibilizar criacao, edicao e exclusao de reviews com nota, descricao e imagens;'
  18 = 'Cadastrar locais a partir de links do Google Maps, extraindo coordenadas geograficas automaticamente;'
  19 = 'Exibir feed de publicacoes, pagina de exploracao e visao detalhada de cada review;'
  20 = 'Oferecer interacoes sociais, como curtidas, comentarios e respostas encadeadas.'
  22 = 'O projeto Orbis nasce da popularizacao do conteudo turistico em redes sociais e da necessidade de registrar experiencias de viagem de forma mais estruturada do que um post isolado. Em vez de apenas publicar fotos, o usuario consegue associar opiniao, nota, localizacao e contexto ao lugar visitado.'
  23 = 'Essa abordagem torna a descoberta de destinos mais util para outras pessoas e tambem transforma o historico de viagens do proprio usuario em um acervo navegavel, com perfil, interacoes e dados persistidos em uma arquitetura moderna baseada em servicos.'
  25 = 'No projeto Orbis, a metodologia agil organiza a implementacao em ciclos curtos, com entregas incrementais e validacao continua da experiencia do usuario. Cada sprint prioriza um bloco funcional da aplicacao, permitindo evoluir interface, dados e integracoes de forma coordenada.'
  26 = 'Sprint 1'
  27 = ': estruturacao do frontend React, roteamento e base visual da aplicacao'
  28 = 'Sprint 2'
  29 = ': autenticacao, perfil de usuario e persistencia principal com Firebase'
  30 = 'Sprint 3'
  31 = ': publicacao de reviews, cadastro de locais, comentarios, curtidas e ajustes finais'
  32 = 'Ao final de cada ciclo, o sistema e revisado, testado e refinado, garantindo evolucao constante sem perder a coesao entre as funcionalidades principais do Orbis.'
  33 = 'Pagina Inicial do Orbis'
  34 = 'Pagina de Detalhe da Review'
  35 = 'Arquitetura do Sistema'
  38 = 'RF01: Cadastrar e autenticar usuarios com e-mail, senha e nome de exibicao'
  39 = 'RF02: Explorar reviews publicas no feed inicial e na pagina de exploracao'
  40 = 'RF03: Publicar reviews com nota, descricao, imagens e associacao a um local'
  41 = 'RF04: Cadastrar locais a partir de nome e link do Google Maps'
  42 = 'RF05: Curtir posts, comentar e responder comentarios de outras publicacoes'
  43 = 'RF06: Editar perfil e gerenciar as proprias reviews'
  45 = 'RNF01: Interface web responsiva em React com navegacao por rotas'
  46 = 'RNF02: Autenticacao e dados principais persistidos no ecossistema Firebase'
  47 = 'RNF03: Upload de imagens em servico externo e validacoes de formulario no cliente'
  52 = 'Visitante'
  53 = 'Pode navegar pelo feed, explorar reviews e visualizar detalhes publicos das publicacoes'
  54 = 'Usuario autenticado'
  55 = 'Pode publicar reviews, interagir com posts, cadastrar locais e editar o proprio perfil'
  58 = 'Nesta secao sera apresentado o detalhamento dos seguintes casos de uso:'
  59 = 'Registrar conta'
  60 = 'Editar perfil'
  61 = 'Publicar review'
  62 = 'Visualizar review'
  63 = 'Cadastrar local'
  64 = 'Interagir com review'
  65 = 'CSU01 - Registrar conta'
  66 = 'Caso de Uso 1'
  67 = 'Registro de usuario'
  69 = 'Criar uma conta no Orbis com e-mail, senha e nome de exibicao'
  71 = 'Visitante'
  73 = 'A aplicacao deve estar disponivel para acesso'
  75 = 'Visitante acessa a tela de autenticacao;'
  76 = 'Preenche nome de exibicao, e-mail e senha para criar a conta;'
  77 = 'O sistema registra o usuario no Firebase Authentication e cria o perfil inicial.'
  78 = 'CSU02 - Editar perfil'
  79 = 'Caso de Uso 2'
  80 = 'Editar perfil'
  82 = 'Atualizar dados publicos do perfil'
  84 = 'Usuario autenticado'
  86 = 'O usuario deve estar autenticado'
  88 = 'Usuario acessa a pagina de perfil;'
  89 = 'Altera nome de exibicao, bio e foto de perfil;'
  90 = 'O sistema salva as alteracoes e atualiza os dados vinculados ao usuario.'
  91 = 'CSU03 - Excluir post'
  92 = 'Caso de Uso 3'
  93 = 'Excluir post'
  95 = 'Remover uma review propria do sistema'
  97 = 'Usuario autenticado'
  99 = 'A publicacao deve pertencer ao usuario logado'
  101 = 'Usuario seleciona uma review na area de perfil;'
  102 = 'Confirma a exclusao do conteudo;'
  103 = 'O sistema remove o post, suas curtidas e comentarios associados.'
  104 = 'CSU04 - Visualizar review'
  105 = 'Caso de Uso 4'
  106 = 'Visualizar review'
  108 = 'Exibir os detalhes completos de uma publicacao'
  110 = 'Visitante ou usuario autenticado'
  112 = 'A review deve existir na base de dados'
  114 = 'Usuario acessa o feed, a pagina Explorar ou um link direto;'
  115 = 'Seleciona uma publicacao especifica;'
  116 = 'O sistema exibe descricao, imagens, autor, nota, mapa e comentarios.'
  117 = 'CSU05 - Publicar review'
  118 = 'Caso de Uso 5'
  119 = 'Publicar review'
  121 = 'Criar uma nova review associada a um local;'
  123 = 'Usuario autenticado'
  125 = 'O usuario deve estar autenticado'
  126 = 'E necessario selecionar um local e informar ao menos uma imagem.'
  128 = '1. Usuario acessa a tela de criacao de post;'
  129 = '2. Escolhe um local existente ou prepara os dados do local;'
  130 = '3. Informa nota, descricao e imagens da experiencia;'
  131 = '4. O sistema salva a review e a disponibiliza no feed.'
  133 = 'O formulario esta incompleto ou contem dados invalidos;'
  134 = 'O sistema bloqueia o envio e exibe a mensagem correspondente.'
  135 = 'CSU06 - Cadastrar local'
  136 = 'Caso de Uso 6'
  137 = 'Cadastrar local'
  139 = 'Registrar um destino novo a partir de um link do Google Maps.'
  141 = 'Usuario autenticado'
  143 = 'O link informado deve conter coordenadas validas;'
  144 = 'O local nao pode existir previamente com o mesmo nome.'
  146 = 'Usuario acessa a area de cadastro de local;'
  147 = 'Informa nome e cola o link do Google Maps;'
  148 = 'O sistema extrai latitude e longitude automaticamente;'
  149 = 'O local e salvo e passa a ficar disponivel nas proximas reviews.'
  151 = 'Se o link nao permitir extrair coordenadas, o cadastro e recusado;'
  152 = 'O sistema solicita correcao dos dados antes de prosseguir.'
  153 = 'CSU07 - Interagir com review'
  154 = 'Caso de Uso 7'
  155 = 'Interagir com review'
  157 = 'Curtir publicacoes, comentar e responder comentarios em uma review;'
  159 = 'Usuario autenticado'
  161 = '1. O usuario deve estar autenticado.'
  162 = '2. A review deve existir.'
  163 = '3. O comentario precisa conter conteudo valido.'
  165 = '1. Usuario abre uma publicacao;'
  166 = '2. Escolhe curtir, comentar ou responder a outro comentario;'
  167 = '3. O sistema registra a interacao na base de dados;'
  168 = '4. A interface atualiza contagens e exibe o novo estado da review.'
  171 = 'O Orbis atende a uma necessidade contemporanea de organizar experiencias de viagem com mais contexto, interacao e reaproveitamento de informacoes do que em publicacoes isoladas. A combinacao entre feed social, perfil, reviews detalhadas e localizacao torna a plataforma util tanto para quem compartilha quanto para quem busca referencias sobre destinos.'
  172 = 'Como evolucao futura, o projeto pode incorporar busca avancada, filtros por pais ou cidade, rankings de destinos, favoritos, moderacao de conteudo e integracoes cartograficas mais completas.'
  174 = 'https://react.dev/'
  175 = 'https://firebase.google.com/docs e https://cloudinary.com/documentation/image_upload_api_reference para autenticacao, banco e upload de imagens'
  176 = 'Codigo-fonte do projeto Orbis, incluindo componentes React, servicos Firebase e estrutura legada em Express/MySQL.'
}

$textNodes = $document.SelectNodes('//w:t', $docNs)
foreach ($entry in $textReplacements.GetEnumerator()) {
  $node = $textNodes.Item([int]$entry.Key)
  if ($null -ne $node) {
    $node.InnerText = [string]$entry.Value
  }
}

function Set-ParagraphText {
  param(
    [xml]$XmlDocument,
    [System.Xml.XmlNamespaceManager]$NamespaceManager,
    [int]$ParagraphIndex,
    [string]$Text
  )

  $paragraphs = $XmlDocument.SelectNodes('//w:body/w:p', $NamespaceManager)
  $paragraph = $paragraphs.Item($ParagraphIndex)
  if ($null -eq $paragraph) {
    return
  }

  foreach ($drawing in @($paragraph.SelectNodes('.//w:drawing', $NamespaceManager))) {
    [void]$drawing.ParentNode.RemoveChild($drawing)
  }

  foreach ($run in @($paragraph.SelectNodes('./w:r', $NamespaceManager))) {
    [void]$paragraph.RemoveChild($run)
  }

  $wNamespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
  $runNode = $XmlDocument.CreateElement('w', 'r', $wNamespace)
  $textNode = $XmlDocument.CreateElement('w', 't', $wNamespace)
  $textNode.InnerText = $Text
  [void]$runNode.AppendChild($textNode)
  [void]$paragraph.AppendChild($runNode)
}

Set-ParagraphText -XmlDocument $document -NamespaceManager $docNs -ParagraphIndex 65 -Text 'A pagina inicial do Orbis destaca reviews recentes e um carrossel com publicacoes em evidencia, incentivando a descoberta de destinos logo no primeiro acesso.'
Set-ParagraphText -XmlDocument $document -NamespaceManager $docNs -ParagraphIndex 68 -Text 'Na pagina de detalhe, o usuario encontra a review completa, galeria de imagens, autor, nota atribuida, link para o Google Maps e toda a thread de comentarios.'
Set-ParagraphText -XmlDocument $document -NamespaceManager $docNs -ParagraphIndex 128 -Text 'A modelagem funcional do Orbis considera dois perfis principais de interacao: visitante, com acesso ao conteudo publico, e usuario autenticado, com permissoes de publicacao e edicao.'
Set-ParagraphText -XmlDocument $document -NamespaceManager $docNs -ParagraphIndex 194 -Text 'Na arquitetura atual, os dados de usuarios, locais, posts, curtidas e comentarios sao persistidos no Cloud Firestore. A autenticacao utiliza Firebase Authentication e as imagens sao armazenadas no Cloudinary, enquanto o diretorio server/ mantem a referencia da modelagem anterior em Express/MySQL.'

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($documentPath, $document.OuterXml, $utf8NoBom)

[xml]$rels = Get-Content $relsPath
$relsNs = New-Object System.Xml.XmlNamespaceManager($rels.NameTable)
$relsNs.AddNamespace('pr', 'http://schemas.openxmlformats.org/package/2006/relationships')
$linkNode = $rels.SelectSingleNode('//pr:Relationship[@Id=''rId15'']', $relsNs)
if ($null -ne $linkNode) {
  $linkNode.SetAttribute('Target', 'https://react.dev/')
}
[System.IO.File]::WriteAllText($relsPath, $rels.OuterXml, $utf8NoBom)
