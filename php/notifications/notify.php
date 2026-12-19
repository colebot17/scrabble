<?php

// this script is responsible for keeping track of what notification types there are
// and coordinating their formulation and delivery

function notify($conn, $user, $notifType, $notifOptions) {

    // this function delivers a notification of the specified type to the specified user via all methods
    
    // to add a new type, define a template for it in templates/<method>.php

    $sql = "SELECT notificationMethods, name FROM accounts WHERE id='$user'";
    $query = mysqli_query($conn, $sql);
    $row = mysqli_fetch_assoc($query);
    if (!$row) {
        return Array("success" => false, "message" => "User not found");
    }

    $methods = json_decode($row['notificationMethods'], true);
    $methodsModified = false;
    $un = $row['name'];
    for ($i = 0; $i < count($methods); $i++) {
        $met = $methods[$i];
        if ($met["enabled"]) {
            switch ($met["type"]) {
                case 'email':
                    require_once __DIR__ . "/templates/email.php";
                    if (!array_key_exists($notifType, $emailTemplates)) break;
                    [$subject, $body] = $emailTemplates[$notifType](...$notifOptions);
                    require_once "sendEmail.php";
                    $greeting = '<h3 style="margin-bottom:-1em">Hey ' . $un . ',</h3>';
                    $disclaimer = '<p style="font-size:small">You are receiving this email because you signed up for notifications on <a href="https://scrabble.colebot.com">scrabble.colebot.com</a>. <a href="https://scrabble.colebot.com/php/notifications/unsubscribe.php?email=' . $methods[$i]['address'] . '&user=' . $user . '">Unsubscribe</a></p>';
                    sendEmail($met["address"], $subject, $greeting . $body . $disclaimer);
                    break;

                case 'push':
                    require_once __DIR__ . "/templates/push.php";
                    if (!array_key_exists($notifType, $pushTemplates)) break;
                    $messageObj = $pushTemplates[$notifType](...$notifOptions);
                    require_once "sendPush.php";
                    $report = sendPush($met["subscription"], $messageObj);
                    if ($report->isSubscriptionExpired()) {
                        // the subscription is expired, we don't need to keep sending to it
                        if (array_key_exists("deviceId", $met)) {
                            // disable the method (will show status in-browser)
                            $methods[$i]["enabled"] = false;
                        } else {
                            // delete the method if it doesn't have a device id
                            // to keep it associated with a browser
                            unset($methods[$i]);
                            $methods = array_values($methods);
                        }
                        $methodsModified = true;
                    }
                    break;
                
                default:
                    // do nothing (unsupported notification method)
                    break;
            }
        }
    }

    if ($methodsModified) {
        $methodsJson = json_encode($methods);
        $sql = "UPDATE accounts SET notificationMethods='$methodsJson' WHERE id='$user'";
        $query = mysqli_query($conn, $sql);
    }

    return Array("success" => true, "message" => "Notification(s) sent");
}