function getDatabaseErrorMessage(error) {
  switch (error.code) {
    case 'ECONNREFUSED':
      return 'Nao foi possivel conectar ao MySQL. Inicie o MySQL no XAMPP e confira o arquivo .env.';
    case 'ER_BAD_DB_ERROR':
      return 'O banco "orbis" nao existe. Crie o banco no phpMyAdmin e importe o arquivo server/database.sql.';
    case 'ER_NO_SUCH_TABLE':
      return 'As tabelas do Orbis nao foram criadas. Importe o arquivo server/database.sql no phpMyAdmin.';
    case 'ER_DUP_ENTRY':
      return 'Esse registro ja existe no banco de dados.';
    case 'ER_ACCESS_DENIED_ERROR':
      return 'Usuario ou senha do MySQL invalidos. Ajuste as credenciais no arquivo .env.';
    default:
      return null;
  }
}

module.exports = getDatabaseErrorMessage;
