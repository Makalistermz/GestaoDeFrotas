-- CreateTable
CREATE TABLE `pessoas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(200) NOT NULL,
    `cpf` VARCHAR(11) NOT NULL,
    `telefone` VARCHAR(11) NOT NULL,
    `email` VARCHAR(250) NOT NULL,
    `matricula` INTEGER NULL,
    `senha` VARCHAR(150) NOT NULL,
    `tipo_usuario` ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    `token_recuperacao` VARCHAR(64) NULL,
    `token_recuperacao_expira_em` DATETIME(3) NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `pessoas_cpf_key`(`cpf`),
    UNIQUE INDEX `pessoas_email_key`(`email`),
    UNIQUE INDEX `pessoas_matricula_key`(`matricula`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `log_acesso` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NOT NULL,
    `dataHora` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `acao` ENUM('login', 'logout') NOT NULL,
    `status` ENUM('sucesso', 'falha') NOT NULL,
    `ip` VARCHAR(20) NULL,
    `navegador` VARCHAR(20) NULL,
    `sistema` VARCHAR(15) NULL,

    INDEX `fk_acesso_usuario`(`usuario_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `log_acesso` ADD CONSTRAINT `fk_acesso_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `pessoas`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;
