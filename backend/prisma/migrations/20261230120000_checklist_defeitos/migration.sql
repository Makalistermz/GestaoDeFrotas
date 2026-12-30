CREATE TABLE `checklist_defeitos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `checklist_id` INTEGER NOT NULL,
    `item_defeito` VARCHAR(150) NOT NULL,
    `status` ENUM('nao_resolvido', 'para_futuro', 'resolvido') NOT NULL DEFAULT 'nao_resolvido',
    `atualizado_em` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_defeitos_checklist_id`(`checklist_id`),
    INDEX `idx_defeitos_status`(`status`),
    PRIMARY KEY (`id`),
    CONSTRAINT `checklist_defeitos_ibfk_1` FOREIGN KEY (`checklist_id`) REFERENCES `checklist`(`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
