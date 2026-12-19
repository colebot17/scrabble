<?php

require_once(__DIR__ . '/../../vendor/autoload.php');
$dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . "/../../");
$dotenv->load();

function sendEmail($to, $subject, $body) {
    $resend = Resend::client($_ENV["RESEND_API_KEY"]);
    $resend->emails->send([
        "from" => "Scrabble - Colebot.com <alerts@scrabble.colebot.com>",
        "to" => $to,
        "subject" => $subject,
        "html" => $body
    ]);
}