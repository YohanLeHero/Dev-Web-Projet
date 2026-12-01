CREATE TABLE `Ouvertures` (
	`Id_Ouverture` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`Token` text NOT NULL,
	`Id_Utilisateur` integer NOT NULL,
	`Id_Booster` integer NOT NULL,
	`Cartes` text NOT NULL,
	`Date_Ouverture` text NOT NULL,
	FOREIGN KEY (`Id_Utilisateur`) REFERENCES `Utilisateurs`(`Id_Utilisateur`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`Id_Booster`) REFERENCES `Boosters`(`Id_Booster`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `Ouvertures_Token_unique` ON `Ouvertures` (`Token`);--> statement-breakpoint
ALTER TABLE `Collection` ADD `Quantite` integer DEFAULT 1 NOT NULL;