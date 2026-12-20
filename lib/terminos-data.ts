export interface TerminosArticle {
  numero: string
  titulo: string
  contenido: string[]
  lista?: string[]
  cierre?: string[]
}

export interface TerminosChapter {
  titulo: string
  articulos: TerminosArticle[]
}

export const TERMINOS_META = {
  titulo: 'TÉRMINOS Y CONDICIONES DE USO DE CHAMBISTA',
  version: 'Versión: 0.1 — Borrador preliminar',
  vigencia: 'Fecha de entrada en vigencia: [Pendiente]',
}

export const TERMINOS_CHAPTERS: TerminosChapter[] = [
  {
    titulo: 'CAPÍTULO I. DISPOSICIONES GENERALES',
    articulos: [
      {
        numero: 'Artículo 1',
        titulo: 'Identificación del titular',
        contenido: [
          'CHAMBISTA es una plataforma tecnológica de intermediación, promoción comercial y conexión entre clientes y proveedores independientes de servicios, administrada por:',
        ],
        lista: [
          'Razón social: [Pendiente de constitución e inscripción].',
          'RUC: [Pendiente].',
          'Domicilio legal: [Pendiente].',
          'Correo electrónico de atención: [Pendiente].',
          'Sitio web oficial: [Pendiente].',
        ],
        cierre: ['En adelante, el titular de la plataforma será denominado «CHAMBISTA».'],
      },
      {
        numero: 'Artículo 2',
        titulo: 'Objeto de los términos y condiciones',
        contenido: [
          'Los presentes Términos y Condiciones regulan el acceso, registro, utilización y funcionamiento de CHAMBISTA, así como los derechos, obligaciones y responsabilidades derivados de las relaciones entre la plataforma, sus clientes y sus proveedores.',
          'Su finalidad es establecer condiciones transparentes de utilización, promover relaciones comerciales confiables y contribuir a la seguridad de los usuarios.',
        ],
      },
      {
        numero: 'Artículo 3',
        titulo: 'Naturaleza de la plataforma',
        contenido: [
          'CHAMBISTA es una plataforma tecnológica que facilita la búsqueda, identificación, recomendación, promoción, comunicación y contratación de servicios ofrecidos por proveedores independientes registrados.',
          'CHAMBISTA no ejecuta directamente los servicios profesionales, técnicos, comerciales o especializados ofrecidos por dichos proveedores.',
          'Los servicios propios de CHAMBISTA comprenden las funcionalidades tecnológicas y comerciales que se encuentren efectivamente habilitadas, entre ellas:',
        ],
        lista: [
          'a) Búsqueda y recomendación de proveedores.',
          'b) Asistencia mediante herramientas de inteligencia artificial.',
          'c) Publicación y promoción de perfiles y servicios.',
          'd) Comunicación y conexión entre usuarios.',
          'e) Gestión de solicitudes, cotizaciones y confirmaciones de servicios.',
          'f) Herramientas de seguimiento y visualización del rendimiento comercial.',
          'g) Gestión de reputación y evaluaciones.',
          'h) Herramientas de marketing, promoción y recurrencia.',
        ],
        cierre: [
          'La disponibilidad de estas funcionalidades podrá variar según el desarrollo de la plataforma y las condiciones comerciales aplicables.',
        ],
      },
      {
        numero: 'Artículo 4',
        titulo: 'Independencia de los proveedores',
        contenido: [
          'Los proveedores registrados en CHAMBISTA actúan por cuenta propia y bajo su propia responsabilidad empresarial, profesional, técnica, comercial y operativa.',
          'El registro y uso de la plataforma no implica, por sí mismo, la existencia de una relación laboral, societaria, de representación, mandato, agencia o exclusividad entre CHAMBISTA y los proveedores.',
          'Los proveedores mantienen autonomía para determinar sus precios, horarios, disponibilidad, métodos de trabajo y aceptación o rechazo de solicitudes, respetando las obligaciones asumidas y las disposiciones legales aplicables.',
          'Cada proveedor será responsable de contar con los conocimientos, permisos, autorizaciones, certificaciones, herramientas, equipos, personal y demás recursos necesarios para prestar legalmente los servicios ofrecidos.',
          'Las empresas proveedoras serán responsables de su personal, representantes, trabajadores y colaboradores conforme a la legislación aplicable.',
        ],
      },
      {
        numero: 'Artículo 5',
        titulo: 'Relaciones contractuales',
        contenido: ['El uso de CHAMBISTA podrá generar las siguientes relaciones contractuales:'],
        lista: [
          'a) Entre CHAMBISTA y el cliente, respecto al acceso y utilización de las funcionalidades de la plataforma.',
          'b) Entre CHAMBISTA y el proveedor, respecto al acceso a herramientas tecnológicas, promoción comercial, suscripciones y demás servicios propios de la plataforma.',
          'c) Entre el cliente y el proveedor, respecto a la negociación, contratación, ejecución y pago del servicio solicitado.',
        ],
        cierre: [
          'CHAMBISTA facilita la relación contractual entre el cliente y el proveedor, sin convertirse por ese solo hecho en parte del contrato de prestación del servicio.',
          'Lo anterior no limita las responsabilidades que correspondan legalmente a CHAMBISTA por sus propias actuaciones, obligaciones u omisiones.',
        ],
      },
      {
        numero: 'Artículo 6',
        titulo: 'Cotizaciones y contratación de servicios',
        contenido: [
          'Los proveedores podrán emitir cotizaciones mediante las funcionalidades habilitadas en CHAMBISTA.',
          'El precio final, alcance, condiciones, materiales, plazos, garantías y demás características del servicio serán determinados por el proveedor y acordados con el cliente.',
          'La aceptación electrónica de una cotización podrá constituir un acuerdo contractual entre el cliente y el proveedor, conforme a la legislación aplicable.',
          'Cuando la naturaleza del servicio lo requiera, las partes podrán celebrar contratos adicionales directamente entre ellas y deberán cumplir las formalidades exigidas por ley.',
          'CHAMBISTA podrá registrar las cotizaciones, aceptaciones, modificaciones, importes y estados de los servicios para fines de trazabilidad, funcionamiento, seguridad y análisis, conforme a su Política de Privacidad.',
        ],
      },
      {
        numero: 'Artículo 7',
        titulo: 'Pagos y obligaciones tributarias',
        contenido: [
          'Los pagos correspondientes a los servicios contratados serán realizados directamente entre el cliente y el proveedor.',
          'CHAMBISTA no recibe, custodia, administra ni procesa dichos fondos mientras no se encuentre habilitado un sistema de pagos expresamente regulado mediante condiciones adicionales.',
          'Los adelantos, pagos parciales, medios de pago, condiciones de devolución y demás acuerdos económicos serán establecidos directamente entre el cliente y el proveedor, respetando la legislación aplicable.',
          'El proveedor será responsable de emitir los comprobantes de pago correspondientes y cumplir sus obligaciones tributarias.',
          'CHAMBISTA emitirá los comprobantes que correspondan por sus propios servicios comerciales y tecnológicos.',
        ],
      },
      {
        numero: 'Artículo 8',
        titulo: 'Responsabilidad sobre la prestación de servicios',
        contenido: [
          'El proveedor será responsable de la correcta ejecución del servicio contratado, de su calidad, seguridad, idoneidad y del cumplimiento de las condiciones acordadas con el cliente.',
          'CHAMBISTA no otorga una garantía contractual propia sobre los trabajos ejecutados por proveedores independientes.',
          'Esta disposición no excluye las garantías ofrecidas por el proveedor, los derechos reconocidos al consumidor ni las responsabilidades legalmente atribuibles a CHAMBISTA.',
          'CHAMBISTA podrá facilitar canales de comunicación, reporte de incidencias y búsqueda de soluciones amistosas, sin sustituir a las autoridades administrativas, judiciales o profesionales competentes.',
        ],
      },
      {
        numero: 'Artículo 9',
        titulo: 'Confirmación y cancelación de servicios',
        contenido: [
          'Los clientes y proveedores podrán registrar la realización, cancelación o existencia de incidencias relacionadas con un servicio mediante las funcionalidades disponibles.',
          'La confirmación de la realización de un servicio no implica una renuncia a formular reclamaciones posteriores ni a ejercer los derechos reconocidos por ley.',
          'Las cancelaciones estarán sujetas a las condiciones previamente informadas y acordadas entre las partes, así como a las políticas de cancelación de CHAMBISTA y a la legislación aplicable.',
          'Las condiciones de cancelación deberán contemplar circunstancias justificadas, situaciones de emergencia, incumplimientos y demás supuestos legalmente reconocidos.',
        ],
      },
      {
        numero: 'Artículo 10',
        titulo: 'Contrataciones externas',
        contenido: [
          'Los clientes y proveedores podrán mantener relaciones comerciales y contratar servicios fuera de CHAMBISTA sin penalización por ese solo hecho.',
          'Las nuevas contrataciones realizadas íntegramente fuera de la plataforma no contarán necesariamente con sus funcionalidades de seguimiento, registro, evaluación y asistencia.',
          'CHAMBISTA no asumirá obligaciones contractuales derivadas exclusivamente de acuerdos externos en los que no haya intervenido, sin perjuicio de las responsabilidades legales que pudieran corresponderle.',
          'Los usuarios conservarán el derecho a reportar conductas relacionadas con la seguridad, fraude o utilización indebida de la plataforma.',
        ],
      },
      {
        numero: 'Artículo 11',
        titulo: 'Ámbito territorial',
        contenido: [
          'CHAMBISTA está orientada inicialmente al mercado peruano, con operaciones en las zonas geográficas habilitadas por la plataforma.',
          'La disponibilidad de servicios dependerá de la ubicación, cobertura, especialidad y disponibilidad de los proveedores registrados.',
          'Los presentes Términos y Condiciones se regirán por la legislación de la República del Perú, sin perjuicio de los derechos y mecanismos de protección legalmente reconocidos a los usuarios.',
        ],
      },
    ],
  },
  {
    titulo: 'CAPÍTULO II. REGISTRO, CUENTAS Y REQUISITOS DE USUARIOS',
    articulos: [
      {
        numero: 'Artículo 12',
        titulo: 'Capacidad legal y requisitos generales',
        contenido: [
          'Podrán registrarse y utilizar CHAMBISTA las personas naturales mayores de dieciocho (18) años que cuenten con capacidad legal para asumir obligaciones, así como las personas jurídicas debidamente representadas.',
          'El registro de una cuenta implica la aceptación de los presentes Términos y Condiciones.',
          'El tratamiento de datos personales se realizará conforme a la Política de Privacidad de CHAMBISTA y a la legislación aplicable, obteniéndose las autorizaciones y consentimientos específicos cuando corresponda.',
          'Los usuarios se comprometen a proporcionar información verdadera, completa, actualizada y legítima durante el registro y utilización de la plataforma.',
        ],
      },
      {
        numero: 'Artículo 13',
        titulo: 'Tipos de usuarios',
        contenido: ['CHAMBISTA reconoce los siguientes tipos de usuarios:'],
        lista: [
          'a) Cliente: persona natural o jurídica que utiliza la plataforma para buscar, solicitar, comparar o contratar servicios.',
          'b) Proveedor independiente: persona natural que ofrece servicios por cuenta propia.',
          'c) Proveedor empresarial: persona jurídica que ofrece servicios mediante sus propios recursos, representantes, trabajadores o colaboradores.',
        ],
        cierre: [
          'Una misma cuenta podrá disponer de funcionalidades de cliente y proveedor, siempre que su titular cumpla los requisitos correspondientes a cada modalidad.',
        ],
      },
      {
        numero: 'Artículo 14',
        titulo: 'Registro de clientes',
        contenido: [
          'Para registrarse y habilitar las funcionalidades correspondientes, los clientes deberán proporcionar la información requerida por CHAMBISTA, que podrá comprender:',
        ],
        lista: [
          'a) Nombres y apellidos.',
          'b) Documento de identidad válido.',
          'c) Número de teléfono celular.',
          'd) Correo electrónico.',
          'e) Fotografía de perfil.',
          'f) Información necesaria para acreditar su capacidad legal.',
          'g) Datos de representación, cuando actúen en nombre de una persona jurídica.',
        ],
        cierre: [
          'La información solicitada deberá ser pertinente, necesaria y proporcional a las finalidades de registro, identificación, seguridad y funcionamiento de la plataforma.',
          'CHAMBISTA podrá establecer diferentes niveles de verificación según las funcionalidades utilizadas y los riesgos asociados.',
        ],
      },
      {
        numero: 'Artículo 15',
        titulo: 'Registro de proveedores',
        contenido: [
          'Los proveedores deberán cumplir los requisitos generales de registro y proporcionar, según corresponda:',
        ],
        lista: [
          'a) Documento de identidad válido.',
          'b) Registro Único de Contribuyentes (RUC) activo y habido.',
          'c) Número de teléfono celular verificado.',
          'd) Correo electrónico verificado.',
          'e) Fotografía personal o identificación gráfica empresarial.',
          'f) Información comercial y descripción de los servicios ofrecidos.',
          'g) Zonas de cobertura y disponibilidad.',
          'h) Documentación profesional, técnica o empresarial requerida para las actividades ofrecidas.',
          'i) Licencias, permisos y autorizaciones exigidos por la legislación aplicable.',
          'j) Documentación adicional necesaria y legalmente admisible para los procedimientos de verificación.',
        ],
        cierre: [
          'El cumplimiento de los requisitos de registro no sustituye las autorizaciones legales necesarias para ejercer una actividad profesional, técnica o comercial.',
        ],
      },
      {
        numero: 'Artículo 16',
        titulo: 'Registro de personas jurídicas',
        contenido: [
          'Las personas jurídicas deberán proporcionar información suficiente para identificar a la organización y acreditar las facultades de la persona que actúa en su representación.',
          'El representante declara contar con facultades suficientes para registrar a la organización y asumir las obligaciones correspondientes.',
          'Las empresas proveedoras serán responsables de seleccionar, supervisar y asignar a su personal, así como de verificar que las personas encargadas de ejecutar los servicios cuenten con las competencias y autorizaciones exigibles.',
          'La empresa proveedora deberá mantener actualizada la información de sus representantes autorizados y comunicar oportunamente cualquier modificación que afecte la administración de su cuenta.',
        ],
      },
      {
        numero: 'Artículo 17',
        titulo: 'Verificación de identidad e información',
        contenido: [
          'CHAMBISTA podrá implementar mecanismos manuales, automatizados o asistidos por terceros autorizados para comprobar la información proporcionada por los usuarios.',
          'Los procedimientos de verificación podrán comprender:',
        ],
        lista: [
          'a) Validación de identidad.',
          'b) Verificación de números telefónicos.',
          'c) Verificación de direcciones de correo electrónico.',
          'd) Consulta de información tributaria mediante fuentes legalmente accesibles.',
          'e) Revisión de documentos profesionales y empresariales.',
          'f) Comprobación de autorizaciones, certificaciones y habilitaciones.',
          'g) Solicitud de actualización o aclaración de información.',
        ],
        cierre: [
          'Los proveedores deberán completar las verificaciones exigidas antes de habilitar públicamente los servicios correspondientes.',
          'Toda verificación se realizará respetando la legislación de protección de datos personales y las restricciones aplicables al acceso y tratamiento de información.',
        ],
      },
      {
        numero: 'Artículo 18',
        titulo: 'Verificaciones especiales según el servicio',
        contenido: [
          'CHAMBISTA podrá establecer requisitos adicionales de verificación para determinadas categorías o especialidades, atendiendo a la naturaleza del servicio, los riesgos para los usuarios y las obligaciones legales aplicables.',
          'Los criterios podrán considerar, entre otros factores, el acceso a domicilios, la atención de personas vulnerables, la manipulación de instalaciones peligrosas y el ejercicio de actividades reguladas.',
          'La solicitud y tratamiento de información relacionada con antecedentes penales, judiciales, policiales o administrativos únicamente procederá cuando exista una base jurídica válida y mediante mecanismos legalmente permitidos.',
          'CHAMBISTA no solicitará ni utilizará información obtenida mediante procedimientos ilícitos, fraudulentos o desproporcionados.',
        ],
      },
      {
        numero: 'Artículo 19',
        titulo: 'Alcance de las verificaciones',
        contenido: [
          'Las verificaciones efectuadas por CHAMBISTA tendrán el alcance correspondiente a los documentos, fuentes y procedimientos efectivamente utilizados.',
          'Las insignias, distintivos o indicadores de verificación deberán identificar la naturaleza de la comprobación realizada.',
          'La verificación de un usuario no constituye una certificación integral de su conducta, capacidad, solvencia, calidad profesional o desempeño futuro.',
          'Lo anterior no excluye la responsabilidad de CHAMBISTA por la diligencia exigible en sus propios procedimientos de verificación ni por la información que comunique a los usuarios.',
        ],
      },
      {
        numero: 'Artículo 20',
        titulo: 'Seguridad y administración de cuentas',
        contenido: [
          'Los usuarios serán responsables de adoptar medidas razonables para proteger sus credenciales de acceso y mantener actualizada su información de contacto.',
          'Las cuentas personales son individuales e intransferibles.',
          'Queda prohibida la venta, cesión, alquiler, préstamo o transferencia no autorizada de cuentas, así como la creación de cuentas destinadas a suplantar identidades, evadir restricciones o realizar actividades fraudulentas.',
          'Las cuentas empresariales únicamente podrán ser administradas por representantes o personas debidamente autorizadas por la organización.',
          'Los usuarios deberán comunicar a CHAMBISTA cualquier acceso no autorizado, pérdida de credenciales, suplantación de identidad o incidente de seguridad del que tengan conocimiento.',
          'CHAMBISTA adoptará las medidas de seguridad que legalmente correspondan para proteger las cuentas y la información tratada.',
        ],
      },
      {
        numero: 'Artículo 21',
        titulo: 'Actualización de información',
        contenido: [
          'Los usuarios deberán mantener actualizada la información proporcionada durante su registro.',
          'Los proveedores deberán comunicar oportunamente cualquier modificación relacionada con:',
        ],
        lista: [
          'a) Su identidad o representación empresarial.',
          'b) Su situación tributaria.',
          'c) La vigencia de licencias y autorizaciones.',
          'd) Sus habilitaciones profesionales.',
          'e) Los servicios ofrecidos.',
          'f) Sus datos de contacto.',
          'g) Cualquier circunstancia que afecte su capacidad legal para prestar los servicios publicados.',
        ],
        cierre: [
          'CHAMBISTA podrá solicitar nuevas verificaciones cuando los documentos hayan vencido, existan inconsistencias, se modifiquen datos relevantes o se identifiquen riesgos objetivos.',
        ],
      },
      {
        numero: 'Artículo 22',
        titulo: 'Suspensión preventiva y restricciones de acceso',
        contenido: [
          'CHAMBISTA podrá aplicar restricciones temporales o suspensiones preventivas cuando existan motivos razonables relacionados con:',
        ],
        lista: [
          'a) Indicios de fraude o suplantación de identidad.',
          'b) Información falsa, adulterada o inconsistente.',
          'c) Incumplimiento de requisitos obligatorios.',
          'd) Riesgos relevantes para la seguridad de los usuarios.',
          'e) Accesos no autorizados.',
          'f) Incumplimientos graves de los presentes Términos y Condiciones.',
          'g) Requerimientos de autoridades competentes.',
        ],
        cierre: [
          'Las medidas adoptadas deberán ser razonables y proporcionales a las circunstancias.',
          'CHAMBISTA informará al usuario sobre la medida y los mecanismos disponibles para solicitar su revisión, salvo cuando exista una restricción legal o una necesidad de seguridad debidamente justificada.',
          'Las condiciones específicas de suspensión, rehabilitación y cancelación de cuentas se desarrollarán en las políticas correspondientes.',
        ],
      },
      {
        numero: 'Artículo 23',
        titulo: 'Desactivación voluntaria de perfiles',
        contenido: [
          'Los proveedores podrán desactivar temporalmente la visibilidad de sus perfiles y configurar su disponibilidad, horarios y zonas de cobertura mediante las funcionalidades habilitadas.',
          'La desactivación del perfil no extingue las obligaciones previamente asumidas frente a clientes o frente a CHAMBISTA.',
          'La cancelación de una suscripción comercial se regirá por sus condiciones específicas y no deberá confundirse con la desactivación temporal de un perfil.',
        ],
      },
      {
        numero: 'Artículo 24',
        titulo: 'Eliminación de cuentas',
        contenido: [
          'Los usuarios podrán solicitar el cierre o eliminación de sus cuentas mediante los canales habilitados por CHAMBISTA.',
          'La eliminación de una cuenta no extingue automáticamente las obligaciones legales o contractuales pendientes.',
          'CHAMBISTA podrá conservar aquella información cuyo tratamiento resulte legalmente necesario para cumplir obligaciones legales, atender controversias, prevenir fraudes o ejercer derechos, durante los plazos correspondientes.',
          'Los datos personales que no deban conservarse serán eliminados, suprimidos o anonimizados conforme a la legislación aplicable y a la Política de Privacidad.',
        ],
      },
      {
        numero: 'Artículo 25',
        titulo: 'Protección y confidencialidad de la información',
        contenido: [
          'CHAMBISTA gestionará la información de registro y los documentos de verificación conforme a su Política de Privacidad y a la legislación vigente.',
          'Los documentos de identidad, credenciales de acceso, documentos de verificación y demás información de carácter privado no serán publicados indiscriminadamente en los perfiles.',
          'La información compartida entre clientes y proveedores deberá limitarse a aquella necesaria para las finalidades correspondientes, respetando las condiciones informadas a los titulares de los datos.',
          'Los usuarios no podrán utilizar los datos personales de otros usuarios para finalidades incompatibles con aquellas que justificaron su acceso ni para actividades ilícitas.',
        ],
      },
    ],
  },
  {
    titulo: 'CAPÍTULO III. DERECHOS Y OBLIGACIONES DE LOS CLIENTES',
    articulos: [
      {
        numero: 'Artículo 26',
        titulo: 'Derechos de los clientes',
        contenido: ['Los clientes de CHAMBISTA tendrán derecho a:'],
        lista: [
          'a) Acceder a las funcionalidades disponibles de la plataforma conforme a los presentes Términos y Condiciones.',
          'b) Recibir información clara, suficiente, veraz y oportuna sobre los servicios propios de CHAMBISTA.',
          'c) Consultar los perfiles, especialidades, experiencia, calificaciones e indicadores de verificación disponibles de los proveedores.',
          'd) Solicitar y comparar cotizaciones de diferentes proveedores.',
          'e) Elegir libremente al proveedor con el que desean contratar.',
          'f) Conocer las condiciones económicas y comerciales de los servicios antes de aceptarlos.',
          'g) Formular consultas, reportes, quejas y reclamaciones.',
          'h) Publicar evaluaciones auténticas sobre sus experiencias.',
          'i) Solicitar la revisión de medidas o restricciones aplicadas a sus cuentas.',
          'j) Ejercer sus derechos relacionados con la protección de datos personales.',
          'k) Ejercer los demás derechos reconocidos por la legislación peruana.',
        ],
      },
      {
        numero: 'Artículo 27',
        titulo: 'Obligaciones generales de los clientes',
        contenido: ['Los clientes se comprometen a:'],
        lista: [
          'a) Utilizar CHAMBISTA de manera lícita, responsable y de buena fe.',
          'b) Proporcionar información verdadera, suficiente y actualizada.',
          'c) Respetar las condiciones de los servicios que hayan contratado.',
          'd) Mantener una conducta respetuosa hacia los proveedores, otros usuarios y representantes de CHAMBISTA.',
          'e) Cumplir las obligaciones económicas y contractuales válidamente asumidas.',
          'f) Abstenerse de realizar actividades fraudulentas, abusivas o perjudiciales.',
          'g) Respetar la privacidad y los datos personales de otros usuarios.',
          'h) Comunicar oportunamente circunstancias que puedan afectar la ejecución de los servicios contratados.',
        ],
      },
      {
        numero: 'Artículo 28',
        titulo: 'Solicitudes de servicios',
        contenido: [
          'Los clientes deberán proporcionar información razonablemente suficiente y precisa sobre los servicios que requieren.',
          'Cuando corresponda, deberán informar sobre:',
        ],
        lista: [
          'a) La naturaleza y alcance del servicio solicitado.',
          'b) La ubicación donde deberá ejecutarse.',
          'c) Las condiciones relevantes del lugar.',
          'd) Los plazos y horarios requeridos.',
          'e) Las restricciones de acceso.',
          'f) Los riesgos conocidos que puedan afectar la seguridad o ejecución del servicio.',
          'g) Cualquier circunstancia relevante para la elaboración de la cotización.',
        ],
        cierre: [
          'Queda prohibida la creación deliberada de solicitudes falsas, simuladas o destinadas a perjudicar a otros usuarios.',
        ],
      },
      {
        numero: 'Artículo 29',
        titulo: 'Solicitud y comparación de cotizaciones',
        contenido: [
          'Los clientes podrán solicitar cotizaciones a uno o varios proveedores y comparar libremente sus propuestas.',
          'La solicitud de una cotización no constituye, por sí misma, una obligación de contratación.',
          'CHAMBISTA podrá implementar límites razonables para prevenir solicitudes automatizadas, fraudulentas, repetitivas o abusivas que afecten el funcionamiento de la plataforma.',
          'Dichas medidas no deberán restringir injustificadamente el derecho de los clientes a comparar ofertas.',
        ],
      },
      {
        numero: 'Artículo 30',
        titulo: 'Aceptación de cotizaciones',
        contenido: [
          'Antes de aceptar una cotización, el cliente deberá revisar las condiciones relevantes del servicio, incluyendo su precio, alcance, plazos, materiales, condiciones de pago y demás características aplicables.',
          'La aceptación electrónica de una cotización podrá generar obligaciones contractuales entre el cliente y el proveedor.',
          'Cualquier modificación posterior deberá ser comunicada y aceptada por las partes cuando corresponda.',
          'La aceptación de una cotización no implica la renuncia a los derechos reconocidos por la legislación aplicable.',
        ],
      },
      {
        numero: 'Artículo 31',
        titulo: 'Obligaciones de pago',
        contenido: [
          'Los clientes deberán cumplir las obligaciones de pago válidamente acordadas con el proveedor, conforme a las condiciones del servicio contratado y a la legislación aplicable.',
          'Los pagos serán realizados directamente al proveedor mediante los mecanismos acordados entre las partes.',
          'CHAMBISTA no administra ni custodia los fondos correspondientes a dichos servicios.',
          'Los clientes deberán adoptar medidas razonables de seguridad antes de efectuar transferencias, adelantos u otros pagos.',
          'En caso de controversia sobre la ejecución, calidad o cumplimiento del servicio, las partes podrán recurrir a los mecanismos de solución de conflictos disponibles y ejercer los derechos que legalmente les correspondan.',
        ],
      },
      {
        numero: 'Artículo 32',
        titulo: 'Condiciones de seguridad',
        contenido: [
          'Cuando el servicio deba ejecutarse en un espacio bajo su control, el cliente deberá facilitar condiciones razonablemente seguras para su realización.',
          'El cliente deberá comunicar los riesgos conocidos que puedan afectar al proveedor, sus trabajadores, colaboradores o terceros.',
          'Estos riesgos podrán comprender, entre otros:',
        ],
        lista: [
          'a) Instalaciones eléctricas peligrosas.',
          'b) Fugas de gas o sustancias peligrosas.',
          'c) Condiciones estructurales inseguras.',
          'd) Presencia de animales que representen un riesgo.',
          'e) Restricciones especiales de acceso.',
          'f) Situaciones de violencia o amenazas.',
          'g) Otras condiciones peligrosas conocidas.',
        ],
        cierre: [
          'El proveedor podrá suspender o interrumpir razonablemente la ejecución del servicio cuando existan riesgos relevantes para la integridad de las personas o los bienes.',
          'Lo anterior no sustituye las obligaciones de seguridad, prevención y diligencia profesional que correspondan al proveedor.',
        ],
      },
      {
        numero: 'Artículo 33',
        titulo: 'Conductas prohibidas',
        contenido: ['Los clientes no podrán utilizar CHAMBISTA para:'],
        lista: [
          'a) Solicitar servicios ilícitos o prohibidos.',
          'b) Realizar fraudes, estafas o suplantaciones de identidad.',
          'c) Amenazar, acosar, intimidar o agredir a otras personas.',
          'd) Realizar actos de discriminación contrarios a la legislación aplicable.',
          'e) Solicitar actividades que vulneren derechos de terceros.',
          'f) Manipular mecanismos de reputación o evaluación.',
          'g) Difundir información personal sin autorización o base jurídica válida.',
          'h) Enviar comunicaciones comerciales no autorizadas.',
          'i) Obtener beneficios mediante engaños o información deliberadamente falsa.',
          'j) Interferir indebidamente con el funcionamiento de la plataforma.',
          'k) Utilizar CHAMBISTA para actividades de explotación, violencia u otras conductas contrarias a la ley.',
        ],
      },
      {
        numero: 'Artículo 34',
        titulo: 'Contratación para terceros',
        contenido: [
          'Los clientes podrán solicitar o contratar servicios destinados a otras personas siempre que cuenten con las autorizaciones necesarias cuando estas resulten exigibles.',
          'El cliente deberá proporcionar únicamente aquella información de terceros que sea necesaria para la coordinación y ejecución del servicio.',
          'Cuando se trate de menores de edad, personas vulnerables o servicios sujetos a regulación especial, deberán cumplirse las condiciones legales correspondientes.',
        ],
      },
      {
        numero: 'Artículo 35',
        titulo: 'Modificaciones y cancelaciones',
        contenido: [
          'El cliente deberá comunicar oportunamente al proveedor cualquier modificación relevante del servicio contratado.',
          'Las modificaciones que afecten el precio, alcance, materiales, ubicación o plazos deberán ser acordadas entre las partes.',
          'Las cancelaciones se sujetarán a las condiciones previamente informadas y aceptadas, a las políticas aplicables y a los derechos reconocidos por ley.',
          'Ninguna disposición contractual podrá impedir al cliente ejercer los derechos de resolución, cancelación o reclamación que legalmente le correspondan.',
        ],
      },
      {
        numero: 'Artículo 36',
        titulo: 'Confirmación de los servicios',
        contenido: [
          'Los clientes deberán registrar de manera veraz el estado de los servicios contratados mediante las funcionalidades habilitadas.',
          'Cuando corresponda, podrán confirmar:',
        ],
        lista: [
          'a) La realización del servicio.',
          'b) La existencia de observaciones.',
          'c) La ejecución parcial del servicio.',
          'd) La cancelación del servicio.',
          'e) La existencia de controversias o incidencias.',
        ],
        cierre: [
          'La confirmación de realización no constituye una renuncia a reclamar por defectos, daños, incumplimientos o garantías aplicables.',
        ],
      },
      {
        numero: 'Artículo 37',
        titulo: 'Evaluaciones y reseñas',
        contenido: [
          'Los clientes podrán publicar evaluaciones relacionadas con experiencias auténticas de contratación.',
          'Las evaluaciones deberán respetar las políticas de contenido y reputación de CHAMBISTA.',
          'Queda prohibido:',
        ],
        lista: [
          'a) Publicar experiencias deliberadamente falsas.',
          'b) Manipular calificaciones mediante cuentas ficticias.',
          'c) Amenazar con evaluaciones negativas para obtener beneficios indebidos.',
          'd) Publicar datos personales privados sin autorización o justificación legal.',
          'e) Utilizar las reseñas para acosar, discriminar o extorsionar.',
        ],
        cierre: [
          'CHAMBISTA no eliminará una evaluación por el solo hecho de ser negativa.',
          'La moderación de contenidos deberá basarse en criterios objetivos, respetando los mecanismos de revisión correspondientes.',
        ],
      },
      {
        numero: 'Artículo 38',
        titulo: 'Protección de la información de los proveedores',
        contenido: [
          'Los clientes deberán utilizar los datos de contacto e información de los proveedores únicamente para finalidades legítimas relacionadas con los servicios solicitados o aquellas debidamente autorizadas.',
          'Queda prohibida la recopilación, comercialización, publicación o utilización ilícita de dicha información.',
          'Los clientes no podrán utilizar los datos obtenidos mediante CHAMBISTA para realizar campañas publicitarias no autorizadas, spam, hostigamiento o actividades fraudulentas.',
        ],
      },
      {
        numero: 'Artículo 39',
        titulo: 'Reporte de incumplimientos e incidencias',
        contenido: ['Los clientes podrán reportar situaciones relacionadas con:'],
        lista: [
          'a) Incumplimientos contractuales.',
          'b) Información falsa de los proveedores.',
          'c) Deficiencias en los servicios.',
          'd) Solicitudes de pagos presuntamente fraudulentos.',
          'e) Agresiones, amenazas o acoso.',
          'f) Daños a personas o bienes.',
          'g) Incidentes de seguridad.',
          'h) Otras conductas contrarias a los presentes Términos y Condiciones.',
        ],
        cierre: [
          'CHAMBISTA podrá solicitar información adicional para evaluar los reportes, adoptar medidas razonables y facilitar la comunicación entre las partes.',
          'La presentación de un reporte no sustituye el derecho de acudir a las autoridades competentes.',
        ],
      },
      {
        numero: 'Artículo 40',
        titulo: 'Responsabilidad de los clientes',
        contenido: [
          'Los clientes responderán por los daños y perjuicios que les sean legalmente atribuibles como consecuencia de sus acciones, omisiones, incumplimientos contractuales o conductas ilícitas.',
          'La determinación de responsabilidad deberá realizarse conforme a la legislación aplicable y a las circunstancias de cada caso.',
          'El cliente no asumirá responsabilidades que correspondan legalmente al proveedor, a CHAMBISTA o a terceros.',
        ],
      },
      {
        numero: 'Artículo 41',
        titulo: 'Medidas frente a incumplimientos',
        contenido: [
          'CHAMBISTA podrá adoptar medidas razonables y proporcionales cuando existan incumplimientos acreditados o riesgos objetivos asociados a la utilización de una cuenta.',
          'Estas medidas podrán comprender:',
        ],
        lista: [
          'a) Advertencias.',
          'b) Solicitudes de aclaración o verificación.',
          'c) Restricciones temporales de funcionalidades.',
          'd) Suspensión preventiva.',
          'e) Suspensión temporal de cuentas.',
          'f) Cancelación de cuentas en casos debidamente justificados.',
        ],
        cierre: [
          'CHAMBISTA deberá considerar la gravedad de la conducta, su reiteración, los riesgos generados y las circunstancias relevantes.',
          'El cliente podrá solicitar la revisión de las medidas adoptadas conforme a los procedimientos correspondientes, sin perjuicio de los derechos que le reconozca la legislación aplicable.',
        ],
      },
    ],
  },
]
