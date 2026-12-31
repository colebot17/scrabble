<?php

// get data from GET/POST
$user = $_POST['user'];
$pwd = $_POST['pwd'];
$name = $_POST['name'];

require_once(__DIR__ . "/util/getConn.php");
$conn = getConn();

// check password
require "verifyPassword.php";
verifyPassword($conn, $user, $pwd);

$sql = "SELECT id, name, allow_stranger_games, friends FROM accounts WHERE name='$name'";
$query = mysqli_query($conn, $sql);
$row = mysqli_fetch_assoc($query);
$friends = json_decode($row["friends"], true);
if ($row && ($row["allow_stranger_games"] || in_array($user, $friends))) {
	$res = [ "errorLevel" => 0, "message" => "The user has been found.",
			 "value" => [ "id" => $row["id"], "name" => $row["name"] ] ];
	echo json_encode($res);
} else {
	$res = [ "errorLevel" => 1, "message" => "The specified user could not be found." ];
	echo json_encode($res);
}

// close the connection
$conn->close();

?>