-- MySQL dump 10.13  Distrib 8.0.43, for Win64 (x86_64)
--
-- Host: localhost    Database: db_ecommerce
-- ------------------------------------------------------
-- Server version	8.0.43

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `cart_items`
--

DROP TABLE IF EXISTS `cart_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cart_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `qty` int NOT NULL,
  `added_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `name` varchar(255) NOT NULL,
  `price_cents` int unsigned NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cart_user_product` (`user_id`,`product_id`),
  KEY `idx_cart_user` (`user_id`),
  KEY `idx_cart_product` (`product_id`),
  CONSTRAINT `fk_cart_prod` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_cart_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `cart_items_chk_qty` CHECK ((`qty` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=52 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cart_items`
--

LOCK TABLES `cart_items` WRITE;
/*!40000 ALTER TABLE `cart_items` DISABLE KEYS */;
INSERT INTO `cart_items` VALUES (48,1,18,1,'2025-10-25 10:40:01','2025-10-25 10:40:01','Wireless Earbuds Pro',12900),(49,1,17,1,'2025-10-25 10:40:02','2025-10-25 10:40:02','Smartphone X2',69900),(50,1,12,1,'2025-10-25 10:40:03','2025-10-25 10:40:03','Wireless Earbuds Pro',12900),(51,1,11,1,'2025-10-25 10:40:03','2025-10-25 10:40:03','Smartphone X2',69900);
/*!40000 ALTER TABLE `cart_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contact_messages`
--

DROP TABLE IF EXISTS `contact_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `contact_messages` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contact_messages`
--

LOCK TABLES `contact_messages` WRITE;
/*!40000 ALTER TABLE `contact_messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `contact_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `order_items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `order_id` bigint unsigned NOT NULL,
  `product_id` bigint unsigned NOT NULL,
  `name` varchar(255) NOT NULL,
  `price_cents` int unsigned NOT NULL COMMENT 'LBP (snapshot at add time)',
  `qty` int NOT NULL,
  `line_total_cents` int unsigned NOT NULL COMMENT 'LBP (price_cents * qty minus line discounts if any)',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_order_product` (`order_id`,`product_id`),
  KEY `idx_oi_order` (`order_id`),
  KEY `idx_oi_product` (`product_id`),
  CONSTRAINT `fk_oi_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_oi_prod` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `order_items_chk_qty` CHECK ((`qty` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (14,17,5,'Smartphone X2',69900,5,349500,'2025-10-25 08:34:25','2025-10-25 08:34:25'),(15,18,9,'Classic Denim Jacket',5900,1,5900,'2025-10-25 09:49:38','2025-10-25 09:49:38'),(16,19,9,'Classic Denim Jacket',5900,3,17700,'2025-10-25 09:49:47','2025-10-25 09:49:47'),(17,20,9,'Classic Denim Jacket',5900,1,5900,'2025-10-25 10:36:44','2025-10-25 10:36:44'),(18,20,10,'Running Sneakers',7900,1,7900,'2025-10-25 10:36:44','2025-10-25 10:36:44'),(19,20,14,'Robot Vacuum Cleaner',22900,3,68700,'2025-10-25 10:36:44','2025-10-25 10:36:44'),(20,20,15,'Classic Denim Jacket',5900,1,5900,'2025-10-25 10:36:44','2025-10-25 10:36:44'),(21,20,16,'Running Sneakers',7900,3,23700,'2025-10-25 10:36:44','2025-10-25 10:36:44'),(22,20,21,'Classic Denim Jacket',5900,6,35400,'2025-10-25 10:36:44','2025-10-25 10:36:44');
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL,
  `session_token` char(36) DEFAULT NULL,
  `order_number` varchar(30) DEFAULT NULL,
  `status` enum('draft','pending','processing','sent','on_the_way','received','cancelled') NOT NULL DEFAULT 'draft',
  `subtotal_cents` int unsigned NOT NULL DEFAULT '0' COMMENT 'LBP',
  `shipping_cents` int unsigned NOT NULL DEFAULT '0' COMMENT 'LBP',
  `tax_cents` int unsigned NOT NULL DEFAULT '0' COMMENT 'LBP',
  `discount_cents` int unsigned NOT NULL DEFAULT '0' COMMENT 'LBP',
  `total_cents` int unsigned NOT NULL COMMENT 'LBP',
  `shipping_address_text` text,
  `current_location` varchar(120) DEFAULT NULL,
  `placed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `draft_session` char(36) GENERATED ALWAYS AS (if((`status` = _utf8mb4'draft'),`session_token`,NULL)) STORED,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_orders_number` (`order_number`),
  UNIQUE KEY `uq_one_draft_per_session` (`draft_session`),
  KEY `idx_orders_session` (`session_token`),
  CONSTRAINT `orders_chk_1` CHECK (((`status` <> _utf8mb4'draft') or (`session_token` is not null)))
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` (`id`, `user_id`, `session_token`, `order_number`, `status`, `subtotal_cents`, `shipping_cents`, `tax_cents`, `discount_cents`, `total_cents`, `shipping_address_text`, `current_location`, `placed_at`, `created_at`, `updated_at`) VALUES (17,1,NULL,'ORD-20251025-4784','received',349500,0,0,0,349500,NULL,NULL,'2025-10-25 11:34:25','2025-10-25 08:34:25','2025-10-25 08:34:33'),(18,1,NULL,'ORD-20251025-6537','received',5900,0,0,0,5900,NULL,NULL,'2025-10-25 12:49:38','2025-10-25 09:49:38','2025-10-25 09:49:43'),(19,1,NULL,'ORD-20251025-8322','received',17700,0,0,0,17700,NULL,NULL,'2025-10-25 12:49:47','2025-10-25 09:49:47','2025-10-25 09:49:52'),(20,1,NULL,'ORD-20251025-4345','received',147500,0,0,0,147500,NULL,NULL,'2025-10-25 13:36:44','2025-10-25 10:36:44','2025-10-25 10:36:46');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` text,
  `category` varchar(100) NOT NULL DEFAULT 'general',
  `image_url` varchar(512) DEFAULT NULL,
  `price_cents` int unsigned NOT NULL COMMENT 'LBP minor units',
  `stock_qty` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `products_chk_stock` CHECK ((`stock_qty` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (5,'Smartphone X2','6.7-inch OLED display, 256GB storage, triple camera.','electronics',NULL,69900,25,1,'2025-10-25 08:26:05','2025-10-25 08:26:05'),(6,'Wireless Earbuds Pro','Noise-canceling, 24h battery with charging case.','electronics',NULL,12900,40,1,'2025-10-25 08:26:05','2025-10-25 08:26:05'),(7,'Air Fryer 5L','Digital air fryer with 8 preset modes and auto-shutoff.','home_appliances',NULL,8900,12,1,'2025-10-25 08:26:05','2025-10-25 08:26:05'),(8,'Robot Vacuum Cleaner','Smart mapping, Wi-Fi control, auto-charging dock.','home_appliances',NULL,22900,8,1,'2025-10-25 08:26:05','2025-10-25 08:26:05'),(9,'Classic Denim Jacket','Unisex slim-fit denim jacket, sizes S–XL.','fashion',NULL,5900,20,1,'2025-10-25 08:26:05','2025-10-25 08:26:05'),(10,'Running Sneakers','Lightweight breathable sneakers for everyday comfort.','fashion',NULL,7900,35,1,'2025-10-25 08:26:05','2025-10-25 08:26:05'),(11,'Smartphone X2','6.7-inch OLED display, 256GB storage, triple camera.','electronics',NULL,69900,25,1,'2025-10-25 08:26:18','2025-10-25 08:26:18'),(12,'Wireless Earbuds Pro','Noise-canceling, 24h battery with charging case.','electronics',NULL,12900,40,1,'2025-10-25 08:26:18','2025-10-25 08:26:18'),(13,'Air Fryer 5L','Digital air fryer with 8 preset modes and auto-shutoff.','home_appliances',NULL,8900,12,1,'2025-10-25 08:26:18','2025-10-25 08:26:18'),(14,'Robot Vacuum Cleaner','Smart mapping, Wi-Fi control, auto-charging dock.','home_appliances',NULL,22900,8,1,'2025-10-25 08:26:18','2025-10-25 08:26:18'),(15,'Classic Denim Jacket','Unisex slim-fit denim jacket, sizes S–XL.','fashion',NULL,5900,20,1,'2025-10-25 08:26:18','2025-10-25 08:26:18'),(16,'Running Sneakers','Lightweight breathable sneakers for everyday comfort.','fashion',NULL,7900,35,1,'2025-10-25 08:26:18','2025-10-25 08:26:18'),(17,'Smartphone X2','6.7-inch OLED display, 256GB storage, triple camera system.','electronics','img/products/smartphone.jpg',69900,25,1,'2025-10-25 09:22:39','2025-10-25 09:22:39'),(18,'Wireless Earbuds Pro','Noise-canceling earbuds with 24h battery and charging case.','electronics','img/products/earbuds.jpg',12900,40,1,'2025-10-25 09:22:39','2025-10-25 09:22:39'),(19,'Air Fryer 5L','Digital air fryer with touch screen and 8 cooking presets.','home_appliances','img/products/airfryer.jpg',8900,15,1,'2025-10-25 09:22:39','2025-10-25 09:22:39'),(20,'Smart Vacuum Cleaner','Wi-Fi enabled vacuum with mapping and auto-recharge.','home_appliances','img/products/vacuum.jpg',22900,10,1,'2025-10-25 09:22:39','2025-10-25 09:22:39'),(21,'Classic Denim Jacket','Unisex slim-fit denim jacket, available in sizes S–XL.','fashion','img/products/jacket.jpg',5900,20,1,'2025-10-25 09:22:39','2025-10-25 09:22:39');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `first_name` varchar(150) NOT NULL,
  `last_name` varchar(150) NOT NULL,
  `role` enum('customer','admin') NOT NULL DEFAULT 'customer',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'rony@ghawi.com','$2a$10$8sjcu8KLE5IoQSzsX.TTNeFHpr7.7oo2MEfFt2zL6eAfiM5.I34Zu','Rony','ghawi','customer',1,'2025-10-20 12:22:23','2025-10-20 12:22:23'),(2,'rony1@ghawi2.com','$2a$10$26.1Ev.dYddZ/wtbtg2oWeXRkNn4bvugMnlxIE13FqoK.pvjK8njW','rony1','ghawi2','customer',1,'2025-10-24 09:43:27','2025-10-24 09:43:27'),(3,'n@gmail.com','$2a$10$Pyn5.vZx2SHMN1QZWJX/NOGSs9fa5z1SiMV4NqYBp0tT0eCubdQZi','nader','ycf','customer',1,'2025-10-24 11:55:51','2025-10-24 11:55:51');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-10-25 17:34:32
