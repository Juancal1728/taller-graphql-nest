import { ValidRoles } from '../../user/enums/valid-roles.enum';

export const seedUsers = [
  {
    email: 'admin@icesi.edu.co',
    password: 'Admin12345',
    fullName: 'Admin Icesi',
    roles: [ValidRoles.superadmin],
  },
  {
    email: 'usuario@icesi.edu.co',
    password: 'Teacher12345',
    fullName: 'Teacher Icesi',
    roles: [ValidRoles.user],
  },
];

export const seedPrograms = [
  { name: 'Ingenieria de Sistemas', code: 'SIS', credits: 160 },
  { name: 'Ingenieria Telematica', code: 'TEL', credits: 158 },
  { name: 'Ingenieria Industrial', code: 'IND', credits: 162 },
  { name: 'Ingenieria Bioquimica', code: 'BIOQ', credits: 164 },
  { name: 'Diseno de Medios Interactivos', code: 'DMI', credits: 150 },
  { name: 'Diseno Industrial', code: 'DIN', credits: 152 },
  { name: 'Derecho', code: 'DER', credits: 165 },
  { name: 'Economia y Negocios', code: 'ECN', credits: 148 },
  { name: 'Administracion de Empresas', code: 'ADM', credits: 145 },
  { name: 'Mercadeo Internacional', code: 'MERC', credits: 146 },
  { name: 'Psicologia', code: 'PSI', credits: 155 },
  { name: 'Antropologia', code: 'ANT', credits: 140 },
  { name: 'Medicina', code: 'MED', credits: 280 },
  { name: 'Quimica Farmaceutica', code: 'QFA', credits: 170 },
];

export const seedClubs = [
  {
    name: 'Ajedrez',
    description: 'Torneos y practica semanal',
    maxMembers: 12,
  },
  { name: 'Robotica', description: 'Competencias de robots', maxMembers: 15 },
  { name: 'Fotografia', description: 'Salidas fotograficas', maxMembers: 10 },
  { name: 'Debate', description: 'Modelo de Naciones Unidas', maxMembers: 20 },
  {
    name: 'Programacion Competitiva',
    description: 'Maratones de programacion',
    maxMembers: 8,
  },
  { name: 'Teatro', maxMembers: 18 },
  {
    name: 'Senderismo',
    description: 'Caminatas en los Farallones',
    maxMembers: 25,
  },
  {
    name: 'Duo de Musica',
    description: 'Cupo pequeno para probar el limite',
    maxMembers: 2,
  },
];
