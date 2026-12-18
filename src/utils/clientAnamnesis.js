export const ANAMNESIS_TYPES = [
  {
    id: 'spaPes',
    title: 'Spa dos pés',
    description: 'Cuidados, sensibilidades e condições que podem interferir no atendimento dos pés.',
    fields: [
      {
        key: 'diabetes',
        label: 'Você possui diabetes?',
        type: 'select',
        options: ['Não', 'Sim', 'Prefiro conversar pessoalmente'],
      },
      {
        key: 'circulacao',
        label: 'Possui problemas de circulação nas pernas ou nos pés?',
        type: 'select',
        options: ['Não', 'Sim', 'Não sei informar'],
      },
      {
        key: 'sensibilidade',
        label: 'Possui perda de sensibilidade, formigamento ou neuropatia nos pés?',
        type: 'select',
        options: ['Não', 'Sim', 'Não sei informar'],
      },
      {
        key: 'lesoes',
        label: 'Apresenta feridas, fissuras, micose, verrugas ou irritações nos pés?',
        type: 'select',
        options: ['Não', 'Sim', 'Não sei informar'],
      },
      {
        key: 'alergias',
        label: 'Possui alergia ou sensibilidade a cosméticos, cremes ou esmaltes? Quais?',
        type: 'textarea',
        placeholder: 'Descreva ou informe “nenhuma”.',
      },
      {
        key: 'medicamentos',
        label: 'Utiliza medicamentos ou faz algum tratamento que devemos conhecer?',
        type: 'textarea',
        placeholder: 'Informe apenas o que considerar relevante para o atendimento.',
      },
      {
        key: 'observacoes',
        label: 'Observações adicionais',
        type: 'textarea',
        placeholder: 'Sensibilidades, preferências e outras informações relatadas.',
      },
      {
        key: 'consentimento',
        label: 'A cliente confirma que forneceu as informações acima e autorizou o registro desta ficha para orientar o atendimento.',
        type: 'checkbox',
      },
    ],
  },
  {
    id: 'depilacao',
    title: 'Depilação',
    description: 'Informações sobre a pele, sensibilidades e cuidados relacionados à depilação.',
    fields: [
      {
        key: 'regioes',
        label: 'Quais regiões pretende depilar?',
        type: 'textarea',
        placeholder: 'Ex.: pernas, axilas, buço, virilha…',
      },
      {
        key: 'alergias',
        label: 'Possui alergia a cera, cosméticos, fragrâncias, látex ou outros produtos?',
        type: 'textarea',
        placeholder: 'Descreva ou informe “nenhuma”.',
      },
      {
        key: 'peleSensivel',
        label: 'Considera sua pele sensível ou costuma apresentar irritação?',
        type: 'select',
        options: ['Não', 'Sim', 'Às vezes'],
      },
      {
        key: 'lesoes',
        label: 'Há feridas, irritações, queimaduras, infecções ou lesões na região a depilar?',
        type: 'select',
        options: ['Não', 'Sim', 'Não sei informar'],
      },
      {
        key: 'exposicaoSol',
        label: 'A região recebeu exposição solar intensa ou bronzeamento recentemente?',
        type: 'select',
        options: ['Não', 'Sim', 'Não se aplica'],
      },
      {
        key: 'acidos',
        label: 'Utiliza ácidos, retinoides, esfoliantes ou realiza tratamentos dermatológicos na região?',
        type: 'select',
        options: ['Não', 'Sim', 'Não sei informar'],
      },
      {
        key: 'medicamentos',
        label: 'Utiliza medicamentos ou está realizando algum tratamento que possa afetar a pele?',
        type: 'textarea',
        placeholder: 'Informe, se desejar, o nome do produto ou tratamento.',
      },
      {
        key: 'observacoes',
        label: 'Observações adicionais',
        type: 'textarea',
        placeholder: 'Informações relatadas pela cliente e cuidados combinados.',
      },
      {
        key: 'consentimento',
        label: 'A cliente confirma que forneceu as informações acima e autorizou o registro desta ficha para orientar o atendimento.',
        type: 'checkbox',
      },
    ],
  },
  {
    id: 'manicurePedicure',
    title: 'Manicure e pedicure',
    description: 'Informações sobre unhas, pele, sensibilidades e cuidados das mãos e dos pés.',
    fields: [
      {
        key: 'alergias',
        label: 'Possui alergia ou sensibilidade a esmaltes, removedores, acrílico, gel ou outros produtos?',
        type: 'textarea',
        placeholder: 'Descreva ou informe “nenhuma”.',
      },
      {
        key: 'lesoesUnhas',
        label: 'Apresenta micose, inflamação, feridas, descolamento ou alteração nas unhas?',
        type: 'select',
        options: ['Não', 'Sim', 'Não sei informar'],
      },
      {
        key: 'pele',
        label: 'Possui feridas, irritações ou sensibilidade na pele das mãos ou dos pés?',
        type: 'select',
        options: ['Não', 'Sim', 'Não sei informar'],
      },
      {
        key: 'diabetesCirculacao',
        label: 'Possui diabetes, alteração de circulação ou perda de sensibilidade nas extremidades?',
        type: 'select',
        options: ['Não', 'Sim', 'Prefiro conversar pessoalmente'],
      },
      {
        key: 'cuidadosUnhas',
        label: 'Faz algum tratamento nas unhas ou possui alguma orientação profissional específica?',
        type: 'textarea',
        placeholder: 'Descreva, se houver.',
      },
      {
        key: 'medicamentos',
        label: 'Utiliza medicamentos ou produtos que possam interferir no atendimento?',
        type: 'textarea',
        placeholder: 'Descreva, se desejar.',
      },
      {
        key: 'observacoes',
        label: 'Observações adicionais',
        type: 'textarea',
        placeholder: 'Preferências, cuidados e outras informações relatadas.',
      },
      {
        key: 'consentimento',
        label: 'A cliente confirma que forneceu as informações acima e autorizou o registro desta ficha para orientar o atendimento.',
        type: 'checkbox',
      },
    ],
  },
]

export function getAnamnesisType(typeId) {
  return ANAMNESIS_TYPES.find((type) => type.id === typeId) || null
}

export function emptyAnamnesisAnswers() {
  return Object.fromEntries(
    ANAMNESIS_TYPES.map((type) => [
      type.id,
      Object.fromEntries(type.fields.map((field) => [field.key, field.type === 'checkbox' ? false : ''])),
    ]),
  )
}

export function formatAnamnesisValue(value, field) {
  if (field.type === 'checkbox') return value ? 'Confirmado' : 'Não confirmado'
  if (value === null || value === undefined || value === '') return 'Não informado'
  return String(value)
}
